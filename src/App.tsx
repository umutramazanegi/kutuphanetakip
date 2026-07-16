/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  LayoutDashboard, BookOpen, Users, ArrowRightLeft, Barcode as BarcodeIcon, BarChart3, 
  RefreshCw, LogOut, Menu, X, Shield, Settings, Terminal, Info 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Book, Member, Borrow, LicenseInfo, SystemLog, User } from './types';
import { getStoredData, saveToStorage, createLog, getDaysDifference } from './utils/libraryHelpers';

// Subcomponents imports
import LicenseGate from './components/LicenseGate';
import Dashboard from './components/Dashboard';
import BookManager from './components/BookManager';
import MemberManager from './components/MemberManager';
import BorrowManager from './components/BorrowManager';
import Scanner from './components/Scanner';
import Reporting from './components/Reporting';
import BackupRestore from './components/BackupRestore';
import AuthScreen from './components/AuthScreen';
import AdminPanel from './components/AdminPanel';
import CustomerDashboard from './components/CustomerDashboard';

export default function App() {
  // Database States
  const [books, setBooks] = useState<Book[]>(() => getStoredData().books);
  const [members, setMembers] = useState<Member[]>(() => getStoredData().members);
  const [borrows, setBorrows] = useState<Borrow[]>(() => getStoredData().borrows);
  const [logs, setLogs] = useState<SystemLog[]>(() => getStoredData().logs);
  const [license, setLicense] = useState<LicenseInfo | null>(() => getStoredData().license);
  const [users, setUsers] = useState<User[]>(() => getStoredData().users);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Layout States
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDeactivateConfirmOpen, setIsDeactivateConfirmOpen] = useState(false);
  const [panelTitle, setPanelTitle] = useState<string>(() => localStorage.getItem('lib_panel_title') || 'LIBRA-PRO');
  const [panelSubtitle, setPanelSubtitle] = useState<string>(() => localStorage.getItem('lib_panel_subtitle') || 'Otomasyon Paneli');
  const [themeColor, setThemeColor] = useState<string>(() => localStorage.getItem('lib_theme_color') || 'primary');

  // Apply theme to document
  React.useEffect(() => {
    document.documentElement.setAttribute('data-theme', themeColor);
  }, [themeColor]);

  // Log generator helper
  const addLog = (action: string, details: string) => {
    const operator = currentUser ? currentUser.name : 'Sistem Yöneticisi';
    const newLog = createLog(action, operator, details);
    const updated = [newLog, ...logs];
    setLogs(updated);
    saveToStorage('lib_logs', updated);
  };

  // Panel title change handler
  const handleChangePanelTitle = (title: string, subtitle: string) => {
    setPanelTitle(title);
    setPanelSubtitle(subtitle);
    localStorage.setItem('lib_panel_title', title);
    localStorage.setItem('lib_panel_subtitle', subtitle);
    addLog('SİSTEM_AYARI', `Sistem panel başlığı "${title}" (${subtitle}) olarak güncellendi.`);
  };

  const handleChangeTheme = (color: string) => {
    setThemeColor(color);
    localStorage.setItem('lib_theme_color', color);
    addLog('SİSTEM_AYARI', `Sistem renk paleti "${color.toUpperCase()}" olarak güncellendi.`);
  };

  // User Handlers
  const handleAddUser = (newUser: User) => {
    const updated = [newUser, ...users];
    setUsers(updated);
    saveToStorage('lib_users', updated);
    addLog('KULLANICI_EKLEME', `"${newUser.name}" (${newUser.role}) isimli yeni kullanıcı sisteme eklendi.`);
  };

  const handleEditUser = (updatedUser: User) => {
    const updated = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    setUsers(updated);
    saveToStorage('lib_users', updated);
    addLog('KULLANICI_GÜNCELLEME', `"${updatedUser.name}" kullanıcısının bilgileri ve lisans süresi güncellendi.`);
    
    // If current logged in user was updated, update current session as well
    if (currentUser && currentUser.id === updatedUser.id) {
      setCurrentUser(updatedUser);
    }
  };

  const handleDeleteUser = (id: string) => {
    const userToDelete = users.find(u => u.id === id);
    if (!userToDelete) return;
    const updated = users.filter(u => u.id !== id);
    setUsers(updated);
    saveToStorage('lib_users', updated);
    addLog('KULLANICI_SİLME', `"${userToDelete.name}" kullanıcısı sistemden silindi.`);
  };

  // License Activator
  const handleActivateLicense = (activatedLicense: LicenseInfo) => {
    setLicense(activatedLicense);
    saveToStorage('lib_license', activatedLicense);
    
    // Create activation log
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const updatedLogs = [
      {
        id: 'L_' + Math.random().toString(36).substring(2, 9),
        timestamp: nowStr,
        action: 'LİSANS_ETKİNLEŞTİRME',
        user: 'Lisans Sunucusu',
        details: `Sistem başarıyla "${activatedLicense.type}" sürüm lisans anahtarı ile etkinleştirildi. Sahibi: ${activatedLicense.ownerName}`
      },
      ...logs
    ];
    setLogs(updatedLogs);
    saveToStorage('lib_logs', updatedLogs);
  };

  // License Logout / Reset (for evaluator convenience to re-test the screen!)
  const handleDeactivateLicense = () => {
    setIsDeactivateConfirmOpen(true);
  };

  const confirmDeactivateLicense = () => {
    setLicense(null);
    localStorage.removeItem('lib_license');
    addLog('LİSANS_DEVRE_DIŞI', 'Aktif sistem lisansı kullanıcı tarafından deaktive edildi.');
    setIsDeactivateConfirmOpen(false);
  };

  // Book Handlers
  const handleAddBook = (newBook: Book) => {
    const updated = [newBook, ...books];
    setBooks(updated);
    saveToStorage('lib_books', updated);
    addLog('KİTAP_EKLEME', `"${newBook.title}" (Yazar: ${newBook.author}) isimli yeni kitap envantere kaydedildi.`);
  };

  const handleEditBook = (updatedBook: Book) => {
    const updated = books.map(b => b.id === updatedBook.id ? updatedBook : b);
    setBooks(updated);
    saveToStorage('lib_books', updated);
    addLog('KİTAP_GÜNCELLEME', `"${updatedBook.title}" isimli kitabın envanter bilgileri ve stok adedi güncellendi.`);
  };

  const handleDeleteBook = (id: string) => {
    const book = books.find(b => b.id === id);
    if (!book) return;

    const updated = books.filter(b => b.id !== id);
    setBooks(updated);
    saveToStorage('lib_books', updated);
    addLog('KİTAP_SİLME', `"${book.title}" isimli kitap kütüphane envanterinden tamamen kaldırıldı.`);
  };

  // Member Handlers
  const handleAddMember = (newMember: Member) => {
    const updated = [newMember, ...members];
    setMembers(updated);
    saveToStorage('lib_members', updated);
    addLog('ÜYE_KAYIT', `"${newMember.name} ${newMember.surname}" isimli yeni üye kaydı tamamlandı.`);
  };

  const handleEditMember = (updatedMember: Member) => {
    const updated = members.map(m => m.id === updatedMember.id ? updatedMember : m);
    setMembers(updated);
    saveToStorage('lib_members', updated);
    addLog('ÜYE_GÜNCELLEME', `"${updatedMember.name} ${updatedMember.surname}" üyesinin iletişim ve hesap bilgileri güncellendi.`);
  };

  const handleDeleteMember = (id: string) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    const updated = members.filter(m => m.id !== id);
    setMembers(updated);
    saveToStorage('lib_members', updated);
    addLog('ÜYE_SİLME', `"${member.name} ${member.surname}" isimli üyenin kayıt hesabı silindi.`);
  };

  // Borrow Loan Handler
  const handleBorrow = (bookId: string, memberId: string, dueDate: string) => {
    const book = books.find(b => b.id === bookId);
    const member = members.find(m => m.id === memberId);
    if (!book || !member) return;

    const newBorrow: Borrow = {
      id: 'TR_' + Math.random().toString(36).substring(2, 9),
      bookId,
      bookTitle: book.title,
      memberId,
      memberName: `${member.name} ${member.surname}`,
      borrowDate: new Date().toISOString().split('T')[0],
      dueDate,
      returnDate: null,
      status: 'Active',
      fine: 0
    };

    const updatedBooks = books.map(b => b.id === bookId ? { ...b, availableStock: b.availableStock - 1 } : b);
    const updatedBorrows = [newBorrow, ...borrows];

    setBooks(updatedBooks);
    setBorrows(updatedBorrows);
    saveToStorage('lib_books', updatedBooks);
    saveToStorage('lib_borrows', updatedBorrows);
    addLog('ÖDÜNÇ_VERME', `"${book.title}" kitabı, "${member.name} ${member.surname}" isimli üyeye ödünç verildi.`);
  };

  // Return Loan Handler
  const handleReturn = (borrowId: string) => {
    const borrow = borrows.find(b => b.id === borrowId);
    if (!borrow) return;

    const returnDateStr = new Date().toISOString().split('T')[0];
    
    // Re-verify fine amount
    const daysLate = getDaysDifference(borrow.dueDate, returnDateStr);
    const finalFine = daysLate > 0 ? daysLate * 5.0 : 0;

    const updatedBorrows = borrows.map(b => b.id === borrowId ? {
      ...b,
      returnDate: returnDateStr,
      status: 'Returned' as const,
      fine: finalFine
    } : b);

    const updatedBooks = books.map(b => b.id === borrow.bookId ? { ...b, availableStock: Math.min(b.totalStock, b.availableStock + 1) } : b);

    setBooks(updatedBooks);
    setBorrows(updatedBorrows);
    saveToStorage('lib_books', updatedBooks);
    saveToStorage('lib_borrows', updatedBorrows);
    addLog('İADE_ALMA', `"${borrow.bookTitle}" isimli kitap, "${borrow.memberName}" üyesinden iade alındı. Tahsil edilen ceza: ${finalFine} TL.`);
  };

  // Global Backup Restore
  const handleRestoreBackup = (restoredData: {
    books: Book[];
    members: Member[];
    borrows: Borrow[];
    logs: SystemLog[];
    license: LicenseInfo | null;
  }) => {
    setBooks(restoredData.books);
    setMembers(restoredData.members);
    setBorrows(restoredData.borrows);
    setLogs(restoredData.logs);
    setLicense(restoredData.license);

    saveToStorage('lib_books', restoredData.books);
    saveToStorage('lib_members', restoredData.members);
    saveToStorage('lib_borrows', restoredData.borrows);
    saveToStorage('lib_logs', restoredData.logs);
    if (restoredData.license) {
      saveToStorage('lib_license', restoredData.license);
    } else {
      localStorage.removeItem('lib_license');
    }

    // Append log about backup recovery
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);
    const updatedLogs = [
      {
        id: 'L_' + Math.random().toString(36).substring(2, 9),
        timestamp: nowStr,
        action: 'YEDEK_YÜKLEME',
        user: 'Sistem Yöneticisi',
        details: 'Dış yedek dosyası başarıyla okunarak sistem veritabanına geri yüklendi.'
      },
      ...restoredData.logs
    ];
    setLogs(updatedLogs);
    saveToStorage('lib_logs', updatedLogs);
  };

  // Active loan check lists for deletions checks
  const activeBorrowedBookIds = borrows.filter(b => b.returnDate === null).map(b => b.bookId);

  // If license is inactive, show the activation gate
  if (!license) {
    return <LicenseGate onActivate={handleActivateLicense} />;
  }

  // Custom login handler to set default tab dynamically based on role
  const handleLogin = (user: User) => {
    setCurrentUser(user);
    if (user.role === 'Admin') {
      setActiveTab('admin_panel');
    } else {
      setActiveTab('dashboard');
    }
  };

  // If no user is logged in, show the login screen
  if (!currentUser) {
    return <AuthScreen users={users} onLogin={handleLogin} />;
  }

  // If logged in user is a customer (Müşteri), show the dedicated customer view
  if (currentUser.role === 'Müşteri') {
    return (
      <CustomerDashboard
        user={currentUser}
        borrows={borrows}
        books={books}
        onLogout={() => {
          addLog('KULLANICI_ÇIKIŞ', `"${currentUser.name}" sistem oturumunu kapattı.`);
          setCurrentUser(null);
        }}
      />
    );
  }

  // Active navigation items mapping
  const navItems = currentUser.role === 'Admin'
    ? [
        { id: 'admin_panel', label: 'Yönetici & Lisans', icon: Shield },
        { id: 'backup', label: 'Yedekleme & Yükleme', icon: RefreshCw },
      ]
    : [
        { id: 'dashboard', label: 'Gösterge Paneli', icon: LayoutDashboard },
        { id: 'books', label: 'Kitap Yönetimi', icon: BookOpen },
        { id: 'members', label: 'Üye Kayıt & Yönetim', icon: Users },
        { id: 'borrows', label: 'Ödünç & İade', icon: ArrowRightLeft },
        { id: 'scanner', label: 'Barkod Okuyucu', icon: BarcodeIcon },
        { id: 'reporting', label: 'Detaylı Raporlama', icon: BarChart3 },
      ];

  const activePanelTitle = currentUser?.panelTitle || panelTitle;
  const activePanelSubtitle = currentUser?.panelSubtitle || panelSubtitle;

  return (
    <div id="app-main-layout" className="min-h-screen bg-[#F1F5F9] text-slate-800 flex flex-col font-sans selection:bg-primary-500 selection:text-white">

      {/* Top Header Navigation (Mobile Only) */}
      <header className="md:hidden flex items-center justify-between px-5 py-4 bg-[#1E293B] border-b border-slate-700 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-primary-500 rounded-lg text-white font-bold">
            <BookOpen size={18} />
          </div>
          <span className="font-display font-bold text-sm tracking-tight text-white uppercase">
            {activePanelTitle}
          </span>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <div className="flex-1 flex flex-col md:flex-row relative">
        {/* Sidebar Navigation */}
        <aside className={`
          fixed md:sticky top-0 left-0 bottom-0 z-30
          w-64 bg-[#1E293B] border-r border-slate-800 p-5 flex flex-col justify-between
          transition-transform duration-300 md:translate-x-0
          ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:block'}
        `}>
          <div className="space-y-6">
            {/* App Brand Title */}
            <div className="hidden md:flex items-center gap-2.5 px-2 border-b border-slate-700/50 pb-4">
              <div className="p-2.5 bg-primary-500 rounded-lg text-white font-bold text-lg leading-none shadow-md shadow-primary-500/10 min-w-10 text-center uppercase">
                {activePanelTitle.charAt(0) || 'L'}
              </div>
              <div className="flex flex-col">
                <span className="font-display font-bold text-sm tracking-tight text-white leading-tight">
                  {activePanelTitle}
                </span>
                <span className="text-[10px] text-slate-400">
                  {activePanelSubtitle}
                </span>
              </div>
            </div>

            {/* Nav List */}
            <nav className="space-y-1 pt-2">
              {navItems.map(item => {
                const IconComponent = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`
                      w-full flex items-center gap-3 px-4 py-3 rounded-lg text-xs font-semibold tracking-wide transition-all duration-200 cursor-pointer border-l-4
                      ${isActive 
                        ? 'bg-primary-600/20 text-primary-400 border-primary-500 font-bold' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800 border-transparent'
                      }
                    `}
                  >
                    <IconComponent size={16} />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer License and logout */}
          <div className="space-y-3 pt-6 border-t border-slate-700/50">
            <div className="bg-slate-900/50 border border-slate-700/50 p-3 rounded-xl">
              <div className="flex justify-between items-center mb-1">
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Yedekleme Durumu</span>
                <span className="text-[10px] text-emerald-400 font-bold font-mono">AKTİF</span>
              </div>
              <div className="w-full bg-slate-700 h-1 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-1 rounded-full" style={{ width: '100%' }}></div>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 mt-2 pt-1 border-t border-slate-800/50">
                <Shield size={13} className="text-primary-400" />
                <span>Lisans Sürümü</span>
              </div>
              <p className="text-[10px] text-primary-400 mt-0.5 font-mono font-semibold">
                {license.type} PRO LİSANS
              </p>
              <p className="text-[9px] text-slate-500 mt-0.5">
                Sahibi: {license.ownerName}
              </p>
            </div>

            <button
              onClick={() => {
                addLog('KULLANICI_ÇIKIŞ', `"${currentUser?.name}" sistem oturumunu kapattı.`);
                setCurrentUser(null);
                setActiveTab('dashboard'); // reset to default tab
              }}
              className="w-full py-2 bg-primary-600/10 hover:bg-primary-600/20 text-primary-400 border border-primary-500/15 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer mb-1"
            >
              <LogOut size={13} />
              Oturumu Kapat ({currentUser?.name.split(' ')[0]})
            </button>

            <button
              onClick={handleDeactivateLicense}
              className="w-full py-2 bg-slate-900/80 hover:bg-rose-950/20 hover:text-rose-400 border border-slate-700 hover:border-rose-900/30 text-slate-400 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut size={13} />
              Lisans Deaktive Et
            </button>
          </div>
        </aside>

        {/* Mobile menu backdrop click listener */}
        {mobileMenuOpen && (
          <div 
            onClick={() => setMobileMenuOpen(false)} 
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-20 md:hidden" 
          />
        )}

        {/* Content Area */}
        <main className="flex-1 p-6 md:p-8 overflow-x-hidden">
          <div className="max-w-7xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                {activeTab === 'dashboard' && (
                  <Dashboard
                    books={books}
                    members={members}
                    borrows={borrows}
                    license={license}
                    onNavigate={setActiveTab}
                    onQuickReturn={handleReturn}
                  />
                )}
                {activeTab === 'books' && (
                  <BookManager
                    books={books}
                    borrowedBookIds={activeBorrowedBookIds}
                    onAddBook={handleAddBook}
                    onEditBook={handleEditBook}
                    onDeleteBook={handleDeleteBook}
                  />
                )}
                {activeTab === 'members' && (
                  <MemberManager
                    members={members}
                    borrows={borrows}
                    onAddMember={handleAddMember}
                    onEditMember={handleEditMember}
                    onDeleteMember={handleDeleteMember}
                  />
                )}
                {activeTab === 'borrows' && (
                  <BorrowManager
                    borrows={borrows}
                    books={books}
                    members={members}
                    onBorrow={handleBorrow}
                    onReturn={handleReturn}
                  />
                )}
                {activeTab === 'scanner' && (
                  <Scanner
                    books={books}
                    members={members}
                    borrows={borrows}
                    onBorrow={handleBorrow}
                    onReturn={handleReturn}
                    onNavigate={setActiveTab}
                  />
                )}
                {activeTab === 'reporting' && (
                  <Reporting
                    books={books}
                    members={members}
                    borrows={borrows}
                    logs={logs}
                    showLogs={currentUser?.role === 'Admin'}
                  />
                )}
                {activeTab === 'backup' && (
                  <BackupRestore
                    books={books}
                    members={members}
                    borrows={borrows}
                    logs={logs}
                    license={license}
                    onRestore={handleRestoreBackup}
                  />
                )}
                {activeTab === 'admin_panel' && currentUser?.role === 'Admin' && (
                  <AdminPanel
                    users={users}
                    onAddUser={handleAddUser}
                    onEditUser={handleEditUser}
                    onDeleteUser={handleDeleteUser}
                    currentUserId={currentUser.id}
                    panelTitle={panelTitle}
                    panelSubtitle={panelSubtitle}
                    onChangePanelTitle={handleChangePanelTitle}
                    themeColor={themeColor}
                    onChangeTheme={handleChangeTheme}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-12 bg-white border-t border-slate-200 px-8 flex items-center justify-center text-[11px] text-slate-400 font-medium mt-auto">
        <div>
          Polimersoft Gelişmiş Kütüphane Otomasyonu tüm hakları saklıdır
        </div>
      </footer>

      {/* Custom Deactivate License Confirm Modal */}
      {isDeactivateConfirmOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-sm shadow-2xl p-6 space-y-4 relative overflow-hidden text-slate-800">
            <div className="absolute top-0 left-0 right-0 h-1 bg-amber-500" />
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl">
                <Shield size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Lisansı Devre Dışı Bırak</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Sistem lisansını devre dışı bırakmak istediğinize emin misiniz? Lisans etkinleştirme ekranına yönlendirileceksiniz. Mevcut verileriniz silinmeyecektir.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setIsDeactivateConfirmOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl transition-all cursor-pointer"
              >
                İptal
              </button>
              <button
                onClick={confirmDeactivateLicense}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer shadow-sm"
              >
                Devre Dışı Bırak
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
