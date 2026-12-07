/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Plus, Edit2, Trash2, Search, Filter, BookOpen, Layers, MapPin, Barcode as BarcodeIcon, Calendar, Check, X, ShieldAlert, Download 
} from 'lucide-react';
import { Book } from '../types';
import { guardFeature, planHas } from '../utils/planGate';
import { exportExcelStyled } from '../utils/excelExport';
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';

interface BookManagerProps {
  books: Book[];
  borrowedBookIds: string[]; // List of book IDs currently borrowed to prevent deletion
  onAddBook: (book: Book) => void;
  onEditBook: (book: Book) => void;
  onDeleteBook: (id: string) => void;
}

// Mini SVG Barcode generator component based on ISBN string
export function Barcode({ value }: { value: string }) {
  // Convert ISBN to semi-random but consistent binary lines
  const cleanVal = value.replace(/[^0-9]/g, '') || '9781234567890';
  const paddedVal = cleanVal.padEnd(13, '0').substring(0, 13);
  
  // Create a pseudo-random pattern of black/white bars
  const bars: boolean[] = [];
  // Guard bars
  bars.push(true, false, true);
  for (let i = 0; i < paddedVal.length; i++) {
    const num = parseInt(paddedVal[i]);
    const pattern = num % 2 === 0 ? [true, true, false, false, true] : [true, false, true, true, false];
    bars.push(...pattern);
    if (i === 6) {
      bars.push(false, true, false, true, false); // Center guard
    }
  }
  bars.push(true, false, true); // End guard

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '10px', backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
      <svg width="180" height="48" viewBox="0 0 180 48" style={{ width: '100%', height: '48px' }}>
        <rect width="100%" height="100%" fill="#ffffff" />
        <g transform="translate(10, 2)">
          {bars.map((isBlack, index) => {
            if (isBlack) {
              const width = index % 5 === 0 ? 2 : index % 3 === 0 ? 1.5 : 1;
              return (
                <line 
                  key={index} 
                  x1={index * 1.5} 
                  y1="0" 
                  x2={index * 1.5} 
                  y2="34" 
                  stroke="#000000" 
                  strokeWidth={width} 
                />
              );
            }
            return null;
          })}
        </g>
        <text 
          x="90" 
          y="44" 
          textAnchor="middle" 
          fontSize="9" 
          fontFamily="monospace" 
          fill="#000000" 
          letterSpacing="2"
        >
          {value}
        </text>
      </svg>
    </div>
  );
}

export default function BookManager({ books, borrowedBookIds, onAddBook, onEditBook, onDeleteBook }: BookManagerProps) {
  // States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  const handleExportExcel = () => {
    const headers = ['Kitap ID', 'Kitap Adı', 'Yazar', 'Kategori', 'ISBN', 'Raf', 'Yayın Evi', 'Yayın Yılı', 'Mevcut Stok', 'Toplam Stok', 'Kayıt Tarihi'];
    const rows = filteredBooks.map(b => [
      b.id,
      b.title,
      b.author,
      b.category,
      b.isbn,
      b.shelf,
      b.publisher || '',
      b.publishYear?.toString() || '',
      b.availableStock.toString(),
      b.totalStock.toString(),
      b.addedDate || ''
    ]);
    exportExcelStyled('Kütüphane Kitap Envanteri', headers, rows, 'Kutuphane_Kitap_Envanteri.xls');
  };
  
  // Selection states for barcode printing
  const [selectedBookIds, setSelectedBookIds] = useState<string[]>([]);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPrintWizardOpen, setIsPrintWizardOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const printRef = React.useRef<HTMLDivElement>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [category, setCategory] = useState('Roman');
  const [customCategory, setCustomCategory] = useState('');
  const [isOtherCategory, setIsOtherCategory] = useState(false);
  const [publisher, setPublisher] = useState('');
  const [publishYear, setPublishYear] = useState<number | ''>(2026);
  const [totalStock, setTotalStock] = useState<number | ''>(3);
  const [shelf, setShelf] = useState('');
  const [isbnLoading, setIsbnLoading] = useState(false);

  // ISBN ile hızlı kitap ekleme (Open Library). Paket özelliği: isbn_lookup
  const handleIsbnLookup = async () => {
    guardFeature('isbn_lookup', 'ISBN ile hızlı kitap ekleme', async () => {
      const clean = String(isbn || '').replace(/[^0-9Xx]/g, '');
      if (clean.length < 10) {
        setFormError('Geçerli bir ISBN girin (en az 10 hane).');
        return;
      }
      setIsbnLoading(true);
      setFormError(null);
      try {
        const res = await fetch(`https://openlibrary.org/isbn/${encodeURIComponent(clean)}.json`);
        if (!res.ok) throw new Error('notfound');
        const data = await res.json();
        if (data.title) setTitle(String(data.title));
        if (Array.isArray(data.authors) && data.authors[0]?.key) {
          const ar = await fetch(`https://openlibrary.org${data.authors[0].key}.json`).catch(() => null);
          if (ar && ar.ok) {
            const aj = await ar.json();
            if (aj.name) setAuthor(String(aj.name));
          }
        }
        if (Array.isArray(data.publishers) && data.publishers[0]) setPublisher(String(data.publishers[0]));
        if (data.publish_date) {
          const y = String(data.publish_date).match(/\d{4}/);
          if (y) setPublishYear(Number(y[0]));
        }
        if (Array.isArray(data.subjects) && data.subjects[0]) {
          const standard = ['Roman', 'Tarih', 'Bilim', 'Edebiyat', 'Yazılım', 'Felsefe', 'Sanat'];
          const subj = String(data.subjects[0]);
          const match = standard.find((s) => subj.toLowerCase().includes(s.toLowerCase()));
          if (match) { setCategory(match); setIsOtherCategory(false); }
          else { setCategory('Diğer'); setIsOtherCategory(true); setCustomCategory(subj.slice(0, 40)); }
        }
      } catch {
        setFormError('Bu ISBN ile kayıt bulunamadı. Bilgileri elle girebilirsiniz.');
      } finally {
        setIsbnLoading(false);
      }
    });
  };

  // Print options
  const [printCols, setPrintCols] = useState<number>(3); // 2, 3, or 4 columns
  const [repeatCount, setRepeatCount] = useState<number>(1); // repetition per book
  const [showMetadata, setShowMetadata] = useState<boolean>(true); // show title and author
  const [labelPadding, setLabelPadding] = useState<'sm' | 'md' | 'lg'>('md');

  // Custom alert and dialog states
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Active unique categories
  const categories = ['All', ...Array.from(new Set(books.map(b => b.category)))];

  const handleOpenAddModal = () => {
    setEditingBook(null);
    setTitle('');
    setAuthor('');
    setIsbn('');
    setCategory('Roman');
    setCustomCategory('');
    setIsOtherCategory(false);
    setPublisher('');
    setPublishYear('');
    setTotalStock('');
    setShelf('Raf ' + ['A','B','C','D','E'][Math.floor(Math.random() * 5)] + '-' + (Math.floor(Math.random() * 5) + 1));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (book: Book) => {
    setEditingBook(book);
    setTitle(book.title);
    setAuthor(book.author);
    setIsbn(book.isbn);
    
    const standardCategories = ['Roman', 'Tarih', 'Bilim', 'Edebiyat', 'Yazılım', 'Felsefe', 'Sanat'];
    if (standardCategories.includes(book.category)) {
      setCategory(book.category);
      setIsOtherCategory(false);
      setCustomCategory('');
    } else {
      setCategory('Diğer');
      setIsOtherCategory(true);
      setCustomCategory(book.category);
    }

    setPublisher(book.publisher);
    setPublishYear(book.publishYear);
    setTotalStock(book.totalStock);
    setShelf(book.shelf);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const finalCategory = isOtherCategory ? customCategory.trim() : category;

    if (!title || !author || !isbn || !finalCategory || !publisher || !shelf) {
      setFormError('Lütfen tüm zorunlu alanları doldurun ve geçerli bir kategori seçin/girin.');
      return;
    }

    const parsedPublishYear = typeof publishYear === 'number' ? publishYear : parseInt(publishYear) || 2026;
    const parsedTotalStock = typeof totalStock === 'number' ? totalStock : parseInt(totalStock) || 0;

    if (!parsedTotalStock || parsedTotalStock < 1) {
      setFormError('Lütfen geçerli bir toplam stok adeti girin.');
      return;
    }

    if (editingBook) {
      // Edit mode
      const activeBorrowedCount = editingBook.totalStock - editingBook.availableStock;
      if (parsedTotalStock < activeBorrowedCount) {
        setFormError(`Toplam stok sayısını ${activeBorrowedCount} altına indiremezsiniz çünkü şu anda ${activeBorrowedCount} adet kitap üyelerde ödünçtedir.`);
        return;
      }

      const updated: Book = {
        ...editingBook,
        title,
        author,
        isbn,
        category: finalCategory,
        publisher,
        publishYear: parsedPublishYear,
        totalStock: parsedTotalStock,
        availableStock: parsedTotalStock - activeBorrowedCount,
        shelf
      };
      onEditBook(updated);
    } else {
      // Add mode
      const newBook: Book = {
        id: 'B_' + Math.random().toString(36).substring(2, 9),
        title,
        author,
        isbn,
        category: finalCategory,
        publisher,
        publishYear: parsedPublishYear,
        totalStock: parsedTotalStock,
        availableStock: parsedTotalStock,
        shelf,
        addedDate: new Date().toISOString().split('T')[0]
      };
      onAddBook(newBook);
    }
    setIsModalOpen(false);
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current) return;
    setIsGeneratingPdf(true);
    try {
      const element = printRef.current;

      const imgData = await htmlToImage.toPng(element, {
        pixelRatio: 2,
        backgroundColor: '#ffffff'
      });

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const img = new Image();
      img.src = imgData;
      await new Promise((resolve) => { img.onload = resolve; });
      const pdfHeight = (img.height * pdfWidth) / img.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('kitap-barkodlari.pdf');
    } catch (error) {
      console.error('PDF oluşturulurken hata:', error);
      alert('PDF oluşturulurken bir hata oluştu.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Filter books
  const filteredBooks = books.filter(b => {
    const matchesSearch = 
      b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.isbn.includes(searchTerm);
    const matchesCategory = selectedCategory === 'All' || b.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div id="book-manager-wrapper" className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="absolute left-3.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Kitap Adı, Yazar veya ISBN Ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm outline-none focus:ring-2 focus:ring-primary-500 text-slate-800"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <Filter size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="pl-9 pr-8 py-2 bg-slate-100 border-none rounded-full text-xs text-slate-700 outline-none focus:ring-2 focus:ring-primary-500 appearance-none font-semibold cursor-pointer"
            >
              {categories.map(c => (
                <option key={c} value={c}>
                  Kategori: {c === 'All' ? 'Tümü' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
          <button
            onClick={() => guardFeature('excel_export', 'Excel/CSV dışa aktarma', handleExportExcel)}
            className="w-full sm:w-auto px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-primary-600 border border-slate-200 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shadow-xs"
          >
            <Download size={15} />
            Excel İndir{!planHas('excel_export') && ' 🔒'}
          </button>
          <button
            onClick={handleOpenAddModal}
            className="w-full md:w-auto px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shadow-sm"
          >
            <Plus size={16} />
            Yeni Kitap Ekle
          </button>
        </div>
      </div>

      {/* Selection Control Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-primary-50 border border-primary-100 p-3.5 rounded-xl text-xs text-primary-800">
        <div className="flex items-center gap-3">
          <input 
            type="checkbox"
            id="select-all-books"
            checked={filteredBooks.length > 0 && filteredBooks.every(b => selectedBookIds.includes(b.id))}
            onChange={(e) => {
              if (e.target.checked) {
                const toAdd = filteredBooks.map(b => b.id);
                setSelectedBookIds(Array.from(new Set([...selectedBookIds, ...toAdd])));
              } else {
                const toRemove = filteredBooks.map(b => b.id);
                setSelectedBookIds(selectedBookIds.filter(id => !toRemove.includes(id)));
              }
            }}
            className="w-4 h-4 text-primary-600 border-primary-300 rounded focus:ring-primary-500 cursor-pointer"
          />
          <label htmlFor="select-all-books" className="font-semibold cursor-pointer select-none">
            Listelenen Kitapların Tümünü Seç ({filteredBooks.length} Kitap)
          </label>
          {selectedBookIds.length > 0 && (
            <span className="bg-primary-200/60 px-2.5 py-0.5 rounded-full font-bold text-[10px] text-primary-700">
              {selectedBookIds.length} Kitap Seçildi
            </span>
          )}
        </div>
        
        <div className="flex gap-2 w-full sm:w-auto justify-end">
          {selectedBookIds.length > 0 && (
            <button
              onClick={() => setSelectedBookIds([])}
              className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold rounded-lg transition-all text-[11px] cursor-pointer"
            >
              Seçimleri Temizle
            </button>
          )}
          <button
            onClick={() => {
              guardFeature('pdf_labels', 'PDF barkod & raf etiketi basımı', () => {
                if (selectedBookIds.length === 0) {
                  setAlertMessage('Lütfen önce barkodunu yazdırmak istediğiniz kitapları seçin.');
                } else {
                  setIsPrintWizardOpen(true);
                }
              });
            }}
            className="px-4 py-1.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-sm text-[11px]"
          >
            <BarcodeIcon size={14} />
            A4 Barkod Şablonu Üret ({selectedBookIds.length}){!planHas('pdf_labels') && ' 🔒'}
          </button>
        </div>
      </div>

      {/* Book Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredBooks.map(book => {
          const isBorrowed = borrowedBookIds.includes(book.id);
          return (
            <div 
              key={book.id} 
              className="bg-white border border-slate-200 hover:border-primary-300 hover:shadow-md rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between gap-4 relative group"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <input 
                      type="checkbox"
                      checked={selectedBookIds.includes(book.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        if (e.target.checked) {
                          setSelectedBookIds([...selectedBookIds, book.id]);
                        } else {
                          setSelectedBookIds(selectedBookIds.filter(id => id !== book.id));
                        }
                      }}
                      className="w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500 cursor-pointer"
                    />
                    <span className="px-2 py-0.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-md text-[10px] font-bold uppercase tracking-wider">
                      {book.category}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-800 group-hover:text-primary-600 transition-colors line-clamp-1 mt-1.5" title={book.title}>
                    {book.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1">{book.author}</p>
                </div>
                <div className="flex items-center gap-1 opacity-80 md:opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleOpenEditModal(book)}
                    className="p-1.5 bg-slate-50 border border-slate-200 hover:border-primary-500 hover:text-primary-600 rounded-lg text-slate-500 transition-all cursor-pointer"
                    title="Kitabı Düzenle"
                  >
                    <Edit2 size={13} />
                  </button>
                  <button
                    onClick={() => {
                      if (isBorrowed) {
                        setAlertMessage('Bu kitap şu anda bir üyede ödünçtedir. İade alınmadan silinemez!');
                      } else {
                        setBookToDelete(book);
                      }
                    }}
                    className={`p-1.5 bg-slate-50 border border-slate-200 rounded-lg transition-all cursor-pointer ${
                      isBorrowed 
                        ? 'text-slate-300 cursor-not-allowed hover:bg-slate-50' 
                        : 'hover:border-rose-500 hover:text-rose-600'
                    }`}
                    title={isBorrowed ? 'Ödünçte olan kitap silinemez' : 'Kitabı Sil'}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Shelf and Stock info */}
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-100">
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-primary-500" />
                  <div>
                    <div className="text-[10px] text-slate-400">Konum / Raf</div>
                    <div className="font-semibold text-slate-700">{book.shelf}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen size={14} className="text-emerald-500" />
                  <div>
                    <div className="text-[10px] text-slate-400">Mevcut Stok</div>
                    <div className="font-semibold text-slate-700">
                      {book.availableStock} <span className="text-slate-400 font-normal">/ {book.totalStock}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Barcode representation */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Yayıncı: {book.publisher} ({book.publishYear})</span>
                  <span>Ekleme: {book.addedDate}</span>
                </div>
                <Barcode value={book.isbn} />
              </div>
            </div>
          );
        })}

        {filteredBooks.length === 0 && (
          <div className="col-span-full py-16 flex flex-col items-center justify-center text-slate-400">
            <BookOpen size={48} className="text-slate-300 mb-3" />
            <p className="text-sm font-semibold text-slate-600">Kitap Bulunamadı</p>
            <p className="text-xs text-slate-400 mt-1">Arama kriterlerinize veya kategori filtrenize uygun kitap bulunmamaktadır.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-primary-600" />
            
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen size={16} className="text-primary-600" />
                {editingBook ? 'Kitap Bilgilerini Düzenle' : 'Yeni Kitap Tanımla'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 hover:bg-slate-100 rounded"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex gap-2 text-xs text-rose-700 animate-fade-in">
                  <ShieldAlert size={16} className="shrink-0 text-rose-500" />
                  <span>{formError}</span>
                </div>
              )}
              {editingBook && (
                <div className="p-3 bg-primary-50 border border-primary-100 rounded-xl flex gap-2 text-xs text-primary-700">
                  <ShieldAlert size={16} className="shrink-0 text-primary-500" />
                  <span>
                    Düzenleme modunda kitap stok değişiklikleri mevcut ödünç durumuna göre korumalı olarak güncellenir.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Kitap Adı *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Örn: Nutuk"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Yazar *</label>
                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Örn: Mustafa Kemal Atatürk"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Kategori *</label>
                  <select
                    value={isOtherCategory ? 'Diğer' : category}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'Diğer') {
                        setIsOtherCategory(true);
                        setCategory('Diğer');
                      } else {
                        setIsOtherCategory(false);
                        setCategory(val);
                      }
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-700 cursor-pointer"
                  >
                    <option value="Roman">Roman</option>
                    <option value="Tarih">Tarih</option>
                    <option value="Bilim">Bilim</option>
                    <option value="Edebiyat">Edebiyat</option>
                    <option value="Yazılım">Yazılım</option>
                    <option value="Felsefe">Felsefe</option>
                    <option value="Sanat">Sanat</option>
                    <option value="Diğer">Diğer (Elle Kategori Gir...)</option>
                  </select>

                  {isOtherCategory && (
                    <div className="mt-2 animate-fade-in">
                      <input
                        type="text"
                        required
                        value={customCategory}
                        onChange={(e) => setCustomCategory(e.target.value)}
                        placeholder="Yeni Kategori Adı Girin"
                        className="w-full px-3 py-1.5 bg-slate-50 border border-primary-300 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">ISBN / Barkod Numarası *</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={isbn}
                      onChange={(e) => setIsbn(e.target.value)}
                      placeholder="Örn: 9789751601247"
                      className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800 font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleIsbnLookup}
                      disabled={isbnLoading}
                      className="whitespace-nowrap px-3 py-2 rounded-xl text-[11px] font-bold bg-primary-50 text-primary-700 border border-primary-200 hover:bg-primary-100 disabled:opacity-60"
                      title="ISBN ile kitap bilgilerini otomatik getir"
                    >
                      {isbnLoading ? 'Aranıyor…' : `ISBN ile getir${!planHas('isbn_lookup') ? ' 🔒' : ''}`}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Yayın Evi *</label>
                  <input
                    type="text"
                    required
                    value={publisher}
                    onChange={(e) => setPublisher(e.target.value)}
                    placeholder="Örn: Türk Tarih Kurumu"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Yayın Yılı</label>
                  <input
                    type="number"
                    value={publishYear}
                    onChange={(e) => setPublishYear(e.target.value === '' ? '' : parseInt(e.target.value) || '')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Toplam Stok Adedi *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={totalStock}
                    onChange={(e) => setTotalStock(e.target.value === '' ? '' : parseInt(e.target.value) || '')}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1">Kütüphane Konumu / Raf *</label>
                  <input
                    type="text"
                    required
                    value={shelf}
                    onChange={(e) => setShelf(e.target.value)}
                    placeholder="Örn: Raf A-1"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:border-primary-500 focus:outline-none text-xs text-slate-800"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 mt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-[0.98] flex items-center gap-1 cursor-pointer"
                >
                  <Check size={14} />
                  {editingBook ? 'Değişiklikleri Kaydet' : 'Kitabı Tanımla'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      {alertMessage && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-55 flex items-center justify-center p-4 animate-fade-in no-print">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Uyarı</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">{alertMessage}</p>
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setAlertMessage(null)}
                className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Confirm Delete Modal */}
      {bookToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-55 flex items-center justify-center p-4 animate-fade-in no-print">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Kitabı Sil</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  <strong>{bookToDelete.title}</strong> isimli kitabı kütüphane envanterinden kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setBookToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={() => {
                  onDeleteBook(bookToDelete.id);
                  setBookToDelete(null);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom A4 Barcode Print Wizard Modal */}
      {isPrintWizardOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex flex-col md:flex-row p-0 md:p-6 justify-center items-stretch animate-fade-in no-print overflow-hidden">
          {/* Settings Sidebar */}
          <div className="w-full md:w-80 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-6 flex flex-col justify-between shadow-xl md:rounded-l-2xl z-10 shrink-0">
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <BarcodeIcon size={16} className="text-primary-600" />
                  A4 Barkod Sihirbazı
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">Seçtiğiniz kitapların ISBN barkodlarını A4 sayfa şablonuna göre üretin.</p>
              </div>

              {/* Setting: Columns */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Kolon Sayısı (Sütun)</label>
                <div className="grid grid-cols-3 gap-2">
                  {[2, 3, 4].map(cols => (
                    <button
                      key={cols}
                      onClick={() => setPrintCols(cols)}
                      className={`py-1.5 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
                        printCols === cols 
                          ? 'bg-primary-600 text-white border-primary-600 shadow-xs' 
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cols} Kolon
                    </button>
                  ))}
                </div>
              </div>

              {/* Setting: Repeat Count */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Kitap Başına Kopya Adedi</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setRepeatCount(Math.max(1, repeatCount - 1))}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg border border-slate-200 transition-colors font-bold text-xs cursor-pointer w-8 h-8 flex items-center justify-center animate-active"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={repeatCount}
                    onChange={(e) => setRepeatCount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 px-2 py-1 text-center bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800"
                  />
                  <button
                    onClick={() => setRepeatCount(repeatCount + 1)}
                    className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg border border-slate-200 transition-colors font-bold text-xs cursor-pointer w-8 h-8 flex items-center justify-center animate-active"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Setting: Metadata toggle */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Etiket Bilgileri</label>
                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-slate-600 select-none">
                  <input
                    type="checkbox"
                    checked={showMetadata}
                    onChange={(e) => setShowMetadata(e.target.checked)}
                    className="w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500 cursor-pointer"
                  />
                  <span>Kitap Adı ve Yazarını Göster</span>
                </label>
              </div>

              {/* Setting: Label Padding */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">Etiket Boyutu / Boşluk</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['sm', 'md', 'lg'] as const).map(padding => (
                    <button
                      key={padding}
                      onClick={() => setLabelPadding(padding)}
                      className={`py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer ${
                        labelPadding === padding 
                          ? 'bg-primary-600 text-white border-primary-600 font-bold' 
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {padding === 'sm' ? 'Dar' : padding === 'md' ? 'Orta' : 'Geniş'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Statistics */}
              <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Farklı Kitap:</span>
                  <span className="font-bold text-slate-700">
                    {books.filter(b => selectedBookIds.includes(b.id)).length}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Toplam Etiket:</span>
                  <span className="font-bold text-primary-600">
                    {books.filter(b => selectedBookIds.includes(b.id)).length * repeatCount} Adet
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Sayfa Tahmini:</span>
                  <span className="font-bold text-slate-700">
                    {Math.ceil((books.filter(b => selectedBookIds.includes(b.id)).length * repeatCount) / (printCols * 8)) || 1} Sayfa
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-6 border-t border-slate-100 mt-6 md:mt-0">
              <button
                onClick={handleDownloadPdf}
                disabled={isGeneratingPdf}
                className={`w-full py-3 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 ${
                  isGeneratingPdf ? 'bg-slate-400 cursor-not-allowed' : 'bg-primary-600 hover:bg-primary-700 cursor-pointer active:scale-95'
                }`}
              >
                {isGeneratingPdf ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <BarcodeIcon size={14} />
                )}
                {isGeneratingPdf ? 'PDF Hazırlanıyor...' : 'PDF Olarak İndir'}
              </button>
              <button
                onClick={() => setIsPrintWizardOpen(false)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer text-center"
              >
                Geri Dön (Kapat)
              </button>
            </div>
          </div>

          {/* Sheet Preview Container */}
          <div className="flex-1 bg-slate-100 p-6 md:p-8 overflow-y-auto flex justify-center items-start">
            <div className="space-y-4 w-full flex flex-col items-center">
              <div className="text-center text-xs text-slate-400 flex items-center gap-1.5 select-none no-print">
                <span>Sayfa Önizleme (A4 Ölçekli)</span>
                <span>•</span>
                <span>PDF, tarayıcı yazdırma ayarından bağımsız olarak oluşturulur.</span>
              </div>

              {/* Ölçekli önizleme çerçevesi */}
              <div
                className="a4-scaler-frame shrink-0 overflow-hidden"
                style={{ width: 'calc(210mm * 0.62)', height: 'calc(297mm * 0.62)' }}
              >
              <div
                className="a4-scaler"
                style={{ width: '210mm', height: '297mm', transform: 'scale(0.62)', transformOrigin: 'top left' }}
              >
              {/* Actual Printable Page Component */}
              <div 
                id="a4-print-sheet" 
                ref={printRef}
                style={{ 
                  width: '210mm',
                  minHeight: '297mm', 
                  padding: '10mm',
                  boxSizing: 'border-box',
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  position: 'relative',
                  boxShadow: '0 10px 30px rgba(15, 23, 42, 0.15)'
                }}
              >
                <div 
                  style={{ 
                    display: 'grid', 
                    gridTemplateColumns: `repeat(${printCols}, 1fr)`,
                    gap: '4mm'
                  }}
                >
                  {(() => {
                    const selectedList = books.filter(b => selectedBookIds.includes(b.id));
                    const printItems: Book[] = [];
                    selectedList.forEach(book => {
                      for (let i = 0; i < repeatCount; i++) {
                        printItems.push(book);
                      }
                    });

                    if (printItems.length === 0) {
                      return (
                        <div style={{ gridColumn: '1 / -1', padding: '100px 0', textAlign: 'center', color: '#94a3b8' }}>
                          <BarcodeIcon size={48} style={{ margin: '0 auto 12px' }} />
                          <p style={{ fontSize: '14px', fontWeight: 'bold', color: '#475569' }}>Listede Barkod Yok</p>
                          <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px' }}>Geri dönüp listenizden kitap seçin.</p>
                        </div>
                      );
                    }

                    return printItems.map((book, idx) => (
                      <div 
                        key={idx} 
                        style={{ 
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          border: '1px solid #e2e8f0',
                          borderRadius: '4px',
                          textAlign: 'center',
                          backgroundColor: '#ffffff',
                          padding: labelPadding === 'sm' ? '4px' : labelPadding === 'lg' ? '12px' : '8px',
                          height: '34mm',
                          boxSizing: 'border-box',
                          overflow: 'hidden'
                        }}
                      >
                        {showMetadata && (
                          <div style={{ width: '100%' }}>
                            <div 
                              style={{ 
                                fontSize: '9px', 
                                fontWeight: 'bold', 
                                color: '#000000', 
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                lineHeight: '1.2',
                                width: '100%'
                              }} 
                              title={book.title}
                            >
                              {book.title}
                            </div>
                            <div 
                              style={{ 
                                fontSize: '7px', 
                                color: '#64748b', 
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                lineHeight: '1',
                                marginTop: '2px',
                                width: '100%'
                              }}
                            >
                              {book.author}
                            </div>
                          </div>
                        )}
                        <div style={{ width: '100%', flex: '1', display: 'flex', alignItems: 'center', justifyItems: 'center' }}>
                          <Barcode value={book.isbn} />
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>
              </div>
              </div>
            </div>
          </div>
          
          {/* Print Style Injector */}
          <style>{`
            @media print {
              html, body {
                background: white !important;
                color: black !important;
                margin: 0 !important;
                padding: 0 !important;
              }
              body * {
                visibility: hidden !important;
              }
              #a4-print-sheet, #a4-print-sheet * {
                visibility: visible !important;
              }
              .a4-scaler-frame {
                width: auto !important;
                height: auto !important;
                overflow: visible !important;
              }
              .a4-scaler {
                width: auto !important;
                height: auto !important;
                transform: none !important;
              }
              #a4-print-sheet {
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                width: 210mm !important;
                height: 297mm !important;
                margin: 0 !important;
                padding: 10mm !important;
                box-sizing: border-box !important;
                background: white !important;
                color: black !important;
                border: none !important;
                box-shadow: none !important;
                transform: none !important;
                z-index: 9999999 !important;
              }
              .no-print {
                display: none !important;
              }
            }
          `}</style>
        </div>
      )}
    </div>
  );
}
