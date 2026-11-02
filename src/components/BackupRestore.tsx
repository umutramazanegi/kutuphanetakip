/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { 
  Download, Upload, CheckCircle2, AlertTriangle, FileJson, ShieldAlert, Sparkles, RefreshCw, UserCheck, Shield, Lock, Layers
} from 'lucide-react';
import { Book, Member, Borrow, SystemLog, LicenseInfo, User, AppSettings } from '../types';

interface BackupRestoreProps {
  books: Book[];
  members: Member[];
  borrows: Borrow[];
  logs: SystemLog[];
  license: LicenseInfo | null;
  currentUser: User;
  panelTitle: string;
  panelSubtitle: string;
  themeColor: string;
  settings: AppSettings;
  onRestore: (data: {
    books: Book[];
    members: Member[];
    borrows: Borrow[];
    logs: SystemLog[];
    license: LicenseInfo | null;
  }) => void;
  onRestoreUserPanel?: (panelData: {
    panelTitle?: string;
    panelSubtitle?: string;
    photo?: string;
    themeColor?: string;
    dailyFineRate?: number;
    userLogs?: SystemLog[];
  }) => void;
}

export default function BackupRestore({ 
  books, 
  members, 
  borrows, 
  logs, 
  license,
  currentUser,
  panelTitle,
  panelSubtitle,
  themeColor,
  settings,
  onRestore,
  onRestoreUserPanel
}: BackupRestoreProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isAdmin = currentUser.role.trim() === 'Admin';
  const today = new Date().toISOString().split('T')[0];

  // Backup ONLY current user's panel (Settings, appearance, personal activity & loans)
  const handleUserPanelBackup = () => {
    try {
      const userLogs = logs.filter(
        l => l.user === currentUser.name || l.details?.toLowerCase().includes(currentUser.name.toLowerCase())
      );
      const userBorrows = borrows.filter(
        b => b.memberName.toLowerCase().includes(currentUser.name.toLowerCase())
      );

      const panelBackupData = {
        backupType: "user_panel",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        panelOwner: currentUser.name,
        user: {
          id: currentUser.id,
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
          licenseDuration: currentUser.licenseDuration,
          licenseStartDate: currentUser.licenseStartDate,
          licenseEndDate: currentUser.licenseEndDate
        },
        panelSettings: {
          panelTitle: currentUser.panelTitle || panelTitle,
          panelSubtitle: currentUser.panelSubtitle || panelSubtitle,
          photo: currentUser.photo || settings.photo || "",
          themeColor: themeColor,
          dailyFineRate: settings.dailyFineRate
        },
        myActivityLogs: userLogs,
        myBorrows: userBorrows
      };

      const jsonStr = JSON.stringify(panelBackupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const safeUserName = currentUser.name.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
      const filename = `kisisel_panel_yedek_${safeUserName}_${today}.json`;
      
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setUploadSuccess(`"${currentUser.name}" kullanıcısına ait kişisel panel yedeği başarıyla oluşturuldu ve indirildi.`);
      setUploadError(null);
    } catch (e) {
      setUploadError('Panel yedeği oluşturma sırasında beklenmeyen bir hata oluştu.');
      setUploadSuccess(null);
    }
  };

  // Full System Backup (Admin Only)
  const handleFullSystemBackup = () => {
    if (!isAdmin) {
      setUploadError('Tam sistem yedeği alma yetkisi yalnızca sistem yöneticisine (Admin) aittir.');
      return;
    }

    try {
      const fullBackupData = {
        backupType: "full_system",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        books,
        members,
        borrows,
        logs,
        license,
        systemSettings: {
          panelTitle,
          panelSubtitle,
          themeColor,
          settings
        }
      };

      const jsonStr = JSON.stringify(fullBackupData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const filename = `tam_sistem_yedek_${today}.json`;
      
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      setUploadSuccess('Tüm kütüphane veritabanı tam sistem yedeği başarıyla oluşturuldu ve indirildi.');
      setUploadError(null);
    } catch (e) {
      setUploadError('Sistem yedeği oluşturma sırasında beklenmeyen bir hata oluştu.');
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

        // CASE 1: User Panel Backup file
        if (data.backupType === 'user_panel' || (data.panelSettings && !data.books)) {
          if (!onRestoreUserPanel) {
            throw new Error('Panel yedeği geri yükleme fonksiyonu tanımlanmamış.');
          }

          const panelSettings = data.panelSettings || {};
          onRestoreUserPanel({
            panelTitle: panelSettings.panelTitle,
            panelSubtitle: panelSettings.panelSubtitle,
            photo: panelSettings.photo,
            themeColor: panelSettings.themeColor,
            dailyFineRate: panelSettings.dailyFineRate,
            userLogs: data.myActivityLogs || []
          });

          setUploadSuccess(
            `Kişisel panel yedeği başarıyla yüklendi! (${data.panelOwner || currentUser.name} paneline ait başlık, logo, tema ve tercihler güncellendi)`
          );
          setUploadError(null);
          return;
        }

        // CASE 2: Full System Backup file
        if (!isAdmin) {
          throw new Error('Bu dosya tam sistem yedeğidir. Güvenlik politikası gereği normal kullanıcılar tam sistem yedeği yükleyemez. Yalnızca kendi panel yedeğinizi (.json) yükleyebilirsiniz.');
        }

        // Schema validation for full restore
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
          license: data.license || license
        });

        setUploadSuccess(
          `Tam sistem yedeği başarıyla yüklendi! (${data.books.length} Kitap, ${data.members.length} Üye, ${data.borrows.length} Ödünç kaydı sisteme aktarıldı)`
        );
        setUploadError(null);
      } catch (err: any) {
        setUploadError(`Yedek yükleme başarısız: ${err.message || 'Geçersiz dosya formatı'}`);
        setUploadSuccess(null);
      }
    };
    reader.onerror = () => {
      setUploadError('Dosya okuma sırasında hata oluştu.');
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
    <div id="backup-restore-wrapper" className="space-y-6 max-w-4xl mx-auto">
      {/* Role and Mode Header Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
              isAdmin 
                ? 'bg-purple-50 text-purple-700 border border-purple-200' 
                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}>
              {isAdmin ? <Shield size={12} /> : <UserCheck size={12} />}
              {isAdmin ? 'Yönetici Modu (Tam Sistem & Panel)' : 'Kullanıcı Paneli Yedekleme Modu'}
            </span>
          </div>
          <h1 className="text-lg font-black text-slate-800 flex items-center gap-2">
            <RefreshCw className="text-primary-600 animate-spin-slow" size={20} />
            Yedekleme ve Geri Yükleme Merkezi
          </h1>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            {isAdmin 
              ? 'Yönetici olarak hem tüm kütüphane veritabanının genel yedeğini alabilir, hem de kendi panel tercihlerinizi yedekleyebilirsiniz.'
              : `"${currentUser.name}" oturumu: Yalnızca kendi panelinize ait ayarları, başlıkları, logonuzu ve kişisel işlem kayıtlarınızı güvenle bilgisayarınıza yedekleyebilirsiniz.`
            }
          </p>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl shrink-0 text-right">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aktif Oturum</div>
          <div className="text-xs font-bold text-slate-800">{currentUser.name}</div>
          <div className="text-[10px] text-primary-600 font-semibold">{currentUser.role}</div>
        </div>
      </div>

      {/* Non-Admin Security Notice */}
      {!isAdmin && (
        <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex gap-3 text-xs text-blue-800 animate-fade-in shadow-xs">
          <Lock size={18} className="text-blue-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">
            <strong>Kişisel Panel Güvenliği:</strong> Sistem yöneticisi tarafından belirlenen güvenlik kuralları uyarınca, normal kullanıcılar yalnızca <strong>kendi panellerine ait</strong> ayarları (panel başlığı, tema, profil ve işlem kayıtları) yedekleyebilir. Sistem geneli veritabanı yedeği gizlilik nedeniyle yöneticiye aittir.
          </div>
        </div>
      )}

      {/* Success / Error notification */}
      {uploadSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs rounded-2xl flex gap-3 items-start animate-fade-in">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600" />
          <span className="font-medium">{uploadSuccess}</span>
        </div>
      )}

      {uploadError && (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-2xl flex gap-3 items-start animate-fade-in">
          <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-600" />
          <span className="font-medium">{uploadError}</span>
        </div>
      )}

      {/* Backup Cards Grid */}
      <div className={`grid grid-cols-1 ${isAdmin ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-6`}>
        
        {/* Card 1: User Panel Backup (Always Available for Everyone) */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 flex flex-col justify-between shadow-xs hover:border-primary-300 transition-all">
          <div className="space-y-3">
            <div className="p-3 bg-primary-50 border border-primary-100 text-primary-600 rounded-2xl w-fit">
              <Layers size={22} />
            </div>
            <div className="space-y-1">
              <span className="px-2 py-0.5 bg-primary-50 text-primary-700 border border-primary-100 rounded text-[9px] font-bold uppercase tracking-wider">
                Kişisel Yedek
              </span>
              <h3 className="text-sm font-black text-slate-800">Kendi Panelini Yedekle</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Yalnızca size ait panel başlığı, alt başlık, logo, tema tercihi ve gerçekleştirdiğiniz işlem kayıtlarını şifreli JSON olarak kaydedin.
            </p>
          </div>

          <div className="pt-2">
            <button
              onClick={handleUserPanelBackup}
              className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
            >
              <Download size={15} /> Kendi Panelimi İndir (JSON)
            </button>
          </div>
        </div>

        {/* Card 2 (Admin Only): Full System Database Backup */}
        {isAdmin && (
          <div className="bg-white border border-purple-200 p-6 rounded-2xl space-y-4 flex flex-col justify-between shadow-xs hover:border-purple-300 transition-all bg-linear-to-b from-purple-50/20 to-white">
            <div className="space-y-3">
              <div className="p-3 bg-purple-50 border border-purple-100 text-purple-600 rounded-2xl w-fit">
                <Shield size={22} />
              </div>
              <div className="space-y-1">
                <span className="px-2 py-0.5 bg-purple-100 text-purple-800 border border-purple-200 rounded text-[9px] font-bold uppercase tracking-wider">
                  Yönetici Yetkisi
                </span>
                <h3 className="text-sm font-black text-slate-800">Tam Sistem Veritabanı Yedeği</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Tüm kitaplar, üyeler, ödünç/iade hareketleri, lisans bilgisi ve sistem loglarını tek bir genel veritabanı yedeği olarak indirin.
              </p>
            </div>

            <div className="pt-2">
              <button
                onClick={handleFullSystemBackup}
                className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <Download size={15} /> Tam Sistemi Yedekle (JSON)
              </button>
            </div>
          </div>
        )}

        {/* Card: Upload / Restore Backup */}
        <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-4 flex flex-col justify-between shadow-xs">
          <div className="space-y-3">
            <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-2xl w-fit">
              <Upload size={22} />
            </div>
            <div className="space-y-1">
              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded text-[9px] font-bold uppercase tracking-wider">
                Geri Yükleme
              </span>
              <h3 className="text-sm font-black text-slate-800">Yedekten Geri Yükle</h3>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isAdmin 
                ? 'Daha önce indirdiğiniz Tam Sistem veya Kişisel Panel yedek dosyasını (.json) yükleyerek verileri kurtarın.'
                : 'Daha önce indirdiğiniz Kişisel Panel yedek dosyanızı (.json) buraya yükleyerek panel ayarlarınızı anında geri getirin.'
              }
            </p>
          </div>

          {/* Interactive Drag & Drop Area */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-5 text-center transition-all cursor-pointer ${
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
            <FileJson size={24} className="mx-auto text-slate-400 mb-1.5 transition-transform" />
            <p className="text-xs text-slate-700 font-bold">Yedek dosyasını sürükleyin</p>
            <p className="text-[10px] text-slate-400 mt-0.5">veya tıklayarak dosya seçin (.json)</p>
          </div>
        </div>
      </div>

      {/* Safety warnings */}
      <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex gap-3.5">
        <ShieldAlert size={20} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1 text-amber-900">
          <div className="font-bold text-amber-950">Önemli Bilgilendirme:</div>
          <p className="leading-relaxed">
            1. Panel yedek dosyaları yalnızca o kullanıcının panel başlık, alt başlık, logo, tema tercihi ve kendi işlem geçmişini içerir.
          </p>
          <p className="leading-relaxed">
            2. Yedeklerinizi düzenli aralıklarla alarak bilgisayarınızda güvenli bir klasörde saklamanız tavsiye edilir.
          </p>
        </div>
      </div>
    </div>
  );
}
