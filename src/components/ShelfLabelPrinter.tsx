
import React, { useState, useMemo, useRef } from 'react';
import { Printer, CheckSquare, Square, Search, MapPin, Tag, ArrowLeft, Info, Download } from 'lucide-react';
import { Book } from '../types';
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';

interface ShelfLabelPrinterProps {
  books: Book[];
  onBack?: () => void;
}

export default function ShelfLabelPrinter({ books, onBack }: ShelfLabelPrinterProps) {
  const [selectedShelves, setSelectedShelves] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  // Extract unique shelves from books
  const uniqueShelves = useMemo(() => {
    const shelves = books
      .map(b => b.shelf)
      .filter(shelf => shelf && shelf.trim() !== '')
      .filter((value, index, self) => self.indexOf(value) === index)
      .sort((a, b) => a.localeCompare(b, 'tr', { sensitivity: 'base' }));
    return shelves;
  }, [books]);

  const filteredShelves = uniqueShelves.filter(shelf => 
    shelf.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const toggleShelf = (shelf: string) => {
    setSelectedShelves(prev => 
      prev.includes(shelf) 
        ? prev.filter(s => s !== shelf) 
        : [...prev, shelf]
    );
  };

  const toggleAll = () => {
    if (selectedShelves.length === filteredShelves.length) {
      setSelectedShelves([]);
    } else {
      setSelectedShelves(filteredShelves);
    }
  };

  const handleDownloadPdf = async () => {
    if (selectedShelves.length === 0 || !printRef.current) {
      return;
    }
    
    setIsGeneratingPdf(true);
    
    try {
      // Temporarily make the print container visible
      const element = printRef.current;
      element.classList.remove('hidden');
      element.classList.add('block');
      
      const imgData = await htmlToImage.toPng(element, {
        pixelRatio: 2,
        backgroundColor: '#ffffff'
      });
      
      // Hide the print container again
      element.classList.remove('block');
      element.classList.add('hidden');
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      
      // Calculate image dimensions to fit the PDF
      const img = new Image();
      img.src = imgData;
      
      await new Promise((resolve) => {
        img.onload = resolve;
      });
      
      const pdfHeight = (img.height * pdfWidth) / img.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('raf-etiketleri.pdf');
    } catch (error) {
      console.error('PDF oluşturulurken hata:', error);
      alert('PDF oluşturulurken bir hata oluştu.');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-100 no-print">
        <div className="flex items-center gap-3">
          {onBack && (
            <button 
              onClick={onBack}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer"
            >
              <ArrowLeft size={20} className="text-slate-500" />
            </button>
          )}
          <div>
            <h2 className="text-xl font-display font-bold text-slate-800 flex items-center gap-2">
              <Tag className="text-primary-500" size={24} />
              Raf Etiketleri Yazdır
            </h2>
            <p className="text-xs text-slate-500 font-medium">Fiziksel raflarınız için konum etiketleri oluşturun</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleAll}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer"
          >
            {selectedShelves.length === filteredShelves.length ? <CheckSquare size={16} /> : <Square size={16} />}
            {selectedShelves.length === filteredShelves.length ? 'Seçimi Kaldır' : 'Tümünü Seç'}
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={selectedShelves.length === 0 || isGeneratingPdf}
            className={`px-5 py-2 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-md shadow-primary-500/20 ${
              selectedShelves.length === 0 || isGeneratingPdf
                ? 'bg-slate-400 cursor-not-allowed opacity-70' 
                : 'bg-primary-600 hover:bg-primary-700 active:scale-95 cursor-pointer'
            }`}
          >
            {isGeneratingPdf ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Download size={16} />
            )}
            {isGeneratingPdf ? 'Oluşturuluyor...' : `PDF İndir (${selectedShelves.length})`}
          </button>
        </div>
      </div>

      {/* Selection Grid */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden no-print">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Raf ara... (Örn: Raf A-1)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 focus:border-primary-500 rounded-xl outline-none transition-all"
            />
          </div>
          {selectedShelves.length === 0 ? (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-100 rounded-lg text-amber-700 text-[10px] font-bold animate-pulse">
              <Tag size={12} />
              Lütfen aşağıdan raf seçin
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 border border-green-100 rounded-lg text-green-700 text-[10px] font-bold">
              <CheckSquare size={12} />
              {selectedShelves.length} raf seçildi
            </div>
          )}
        </div>

        <div className="p-4 max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
          {filteredShelves.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredShelves.map(shelf => (
                <button
                  key={shelf}
                  onClick={() => toggleShelf(shelf)}
                  className={`flex items-center gap-3 p-3 rounded-xl border transition-all text-left group ${
                    selectedShelves.includes(shelf)
                      ? 'bg-primary-50 border-primary-300 text-primary-700 ring-2 ring-primary-500/10'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className={`p-1 rounded ${selectedShelves.includes(shelf) ? 'bg-primary-500 text-white' : 'bg-slate-100 text-slate-400 group-hover:text-slate-500'}`}>
                    {selectedShelves.includes(shelf) ? <CheckSquare size={16} /> : <Square size={16} />}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold leading-tight truncate">{shelf}</span>
                    <span className="text-[10px] opacity-70">
                      {books.filter(b => b.shelf === shelf).length} Kitap
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center">
              <MapPin size={48} className="mx-auto text-slate-200 mb-3" />
              <p className="text-sm text-slate-500 font-medium">Eşleşen raf bulunamadı</p>
            </div>
          )}
        </div>
      </div>

      {/* PDF View (Hidden visually, used for PDF generation) */}
      <div 
        ref={printRef} 
        className="hidden absolute top-0 left-0 w-[210mm] z-[-1]"
        style={{ 
          color: '#000000', 
          backgroundColor: '#ffffff',
          padding: '40px'
        }}
      >
        <div 
          style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(2, 1fr)', 
            gap: '24px',
            color: '#000000'
          }}
        >
          {selectedShelves.map((shelf, index) => (
            <div 
              key={index} 
              style={{ 
                border: '2px solid #000000',
                padding: '24px',
                textAlign: 'center',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '150px',
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: '#ffffff',
                color: '#000000'
              }}
            >
              <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '8px', backgroundColor: '#000000' }}></div>
              <div style={{ fontSize: '11px', fontWeight: '900', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: '12px', color: '#000000', borderBottom: '2px solid #000000', paddingBottom: '4px', width: '100%' }}>
                KÜTÜPHANE KONUMU
              </div>
              <div style={{ fontSize: '36px', fontWeight: '900', color: '#000000', margin: '8px 0' }}>
                {shelf}
              </div>
              <div style={{ fontSize: '10px', color: '#000000', marginTop: '16px', fontWeight: 'bold' }}>
                POLİMSERSOF KÜTÜPHANE OTOMASYONU
              </div>
              <div style={{ position: 'absolute', bottom: 0, right: 0, padding: '4px', backgroundColor: '#000000', color: '#ffffff', fontSize: '8px', fontWeight: 'bold' }}>
                RAF ETİKETİ
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
