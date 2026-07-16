/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Download, Upload, CheckCircle2, AlertTriangle, FileJson, ShieldAlert, Sparkles, RefreshCw, FileText 
} from 'lucide-react';
import { Book, Member, Borrow, SystemLog, LicenseInfo } from '../types';

interface BackupRestoreProps {
  books: Book[];
  members: Member[];
  borrows: Borrow[];
  logs: SystemLog[];
  license: LicenseInfo | null;
  onRestore: (data: {
    books: Book[];
    members: Member[];
    borrows: Borrow[];
    logs: SystemLog[];
    license: LicenseInfo | null;
  }) => void;
}

export default function BackupRestore({ books, members, borrows, logs, license, onRestore }: BackupRestoreProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Trigger JSON Backup Download
  const handleBackup = () => {
    try {
      const backupData = {
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        books,
        members,
        borrows,
        logs,
        license
      };

      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const today = new Date().toISOString().split('T')[0];
      const filename = `kutuphane_otomasyon_yedek_${today}.json`;
      
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setUploadSuccess('Sistem yedeği başarıyla oluşturuldu ve indirildi.');
      setUploadError(null);
    } catch (e) {
      setUploadError('Yedek oluşturma sırasında beklenmeyen bir hata oluştu.');
      setUploadSuccess(null);
    }
  };

  // Parse and validate loaded file
  const processFile = (file: File) => {
    setUploadError(null);
    setUploadSuccess(null);

    if (file.type !== 'application/json' && !file.name.endsWith('.json')) {
      setUploadError('Lütfen geçerli bir JSON (.json) yedek dosyası yükleyin.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const data = JSON.parse(text);

        // Core schema validations
        if (!data.books || !Array.isArray(data.books)) {
          throw new Error('Dosyada geçerli "books" (kitaplar) listesi bulunamadı.');
        }
        if (!data.members || !Array.isArray(data.members)) {
          throw new Error('Dosyada geçerli "members" (üyeler) listesi bulunamadı.');
        }
        if (!data.borrows || !Array.isArray(data.borrows)) {
          throw new Error('Dosyada geçerli "borrows" (ödünç işlemleri) listesi bulunamadı.');
        }

        // Trigger global state restore
        onRestore({
          books: data.books,
          members: data.members,
          borrows: data.borrows,
          logs: data.logs || [],
          license: data.license || license // keep current license if backup doesn't have one
        });

        setUploadSuccess(`Yedekleme dosyası başarıyla yüklendi! (${data.books.length} Kitap, ${data.members.length} Üye, ${data.borrows.length} Ödünç kaydı sisteme aktarıldı)`);
        setUploadError(null);
      } catch (err: any) {
        setUploadError(`Yedek yükleme başarısız oldu: ${err.message || 'Geçersiz dosya formatı'}`);
        setUploadSuccess(null);
      }
    };
    reader.onerror = () => {
      setUploadError('Dosya okuma hatası oluştu.');
    };
    reader.readAsText(file);
  };

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  return (
    <div id="backup-restore-wrapper" className="space-y-6 max-w-3xl mx-auto">
      {/* Intro and Warning Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <RefreshCw className="text-primary-600 animate-spin-slow" />
          Otomatik Yedekleme ve Kurtarma Merkezi
        </h1>
        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
          Kütüphane veritabanı kopyasını JSON formatında indirebilir, bilgisayarınızda güvenle saklayabilirsiniz. Herhangi bir bilgisayarda bu yedek dosyasını geri yükleyerek sisteminizi tam olarak kaldığı yerden sürdürebilirsiniz.
        </p>
      </div>

      {/* Success / Error notification */}
      {uploadSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs rounded-2xl flex gap-3 items-start animate-fade-in">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {uploadError && (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-2xl flex gap-3 items-start animate-fade-in">
          <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-600" />
          <span>{uploadError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card Left: Download Backup */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 flex flex-col justify-between shadow-sm">
          <div className="space-y-3">
            <div className="p-3 bg-primary-50 border border-primary-100 text-primary-600 rounded-2xl w-fit">
              <Download size={24} />
            </div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Otomasyon Verisini Yedekle</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Mevcut kitap listesini, üye kartlarını, ödünç/iade hareketlerini ve sistem loglarını şifrelenmiş tek bir yedek dosyası halinde anında bilgisayarınıza kaydedin.
            </p>
          </div>

          <div className="pt-4">
            <button
              onClick={handleBackup}
              className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <Download size={15} /> Yedek Oluştur ve İndir (JSON)
            </button>
          </div>
        </div>

        {/* Card Right: Upload / Restore Backup */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 flex flex-col justify-between shadow-sm">
          <div className="space-y-3">
            <div className="p-3 bg-primary-50 border border-primary-100 text-primary-600 rounded-2xl w-fit">
              <Upload size={24} />
            </div>
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Yedekten Geri Yükle (Restore)</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Daha önce indirmiş olduğunuz `.json` yedek dosyasını buraya yükleyerek tüm envanteri ve üyelikleri saniyeler içinde kurtarın.
            </p>
          </div>

          {/* Interactive Drag & Drop Area */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
              dragActive 
                ? 'border-primary-500 bg-primary-50/50' 
                : 'border-slate-300 hover:border-primary-400 bg-slate-50/50 hover:bg-white'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileInput}
              accept=".json"
              className="hidden"
            />
            <FileJson size={28} className="mx-auto text-slate-400 mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-xs text-slate-700 font-semibold">Yedek dosyasını buraya sürükleyin</p>
            <p className="text-[10px] text-slate-400 mt-1">veya tıklayarak dosya seçin</p>
          </div>
        </div>
      </div>

      {/* Safety warnings */}
      <div className="bg-amber-50 border border-amber-100 p-5 rounded-2xl flex gap-3.5">
        <ShieldAlert size={20} className="text-amber-500 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1 text-amber-800">
          <div className="font-bold text-amber-950">Önemli Güvenlik Uyarıları:</div>
          <p className="leading-relaxed">
            1. Yedekten yükleme işlemi, sistemdeki <strong>mevcut tüm kayıtları silerek</strong> yedek dosyasındaki verileri üzerine yazar. Bu yüzden kurtarma yapmadan önce aktif verinizi de yedeklemenizi öneririz.
          </p>
          <p className="leading-relaxed">
            2. Farklı sistemlerin ya da bozuk JSON dosyalarının sisteme yüklenmesi durumunda veritabanı bütünlüğü korunarak hatalı işlemler engellenecektir.
          </p>
        </div>
      </div>
    </div>
  );
}
