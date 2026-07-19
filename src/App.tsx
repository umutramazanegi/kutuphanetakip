/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  LayoutDashboard, BookOpen, Users, ArrowRightLeft, Barcode as BarcodeIcon, BarChart3, 
  RefreshCw, LogOut, Menu, X, Shield, Settings, Terminal, Info, Camera 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Book, Member, Borrow, LicenseInfo, SystemLog, User, AppSettings } from './types';
import { getStoredData, saveToStorage, createLog, getDaysDifference, syncBorrowings } from './utils/libraryHelpers';

// Subcomponents imports
import Dashboard from './components/Dashboard';
import BookManager from './components/BookManager';
import MemberManager from './components/MemberManager';
import BorrowManager from './components/BorrowManager';
import Scanner from './components/Scanner';
import Reporting from './components/Reporting';
import BackupRestore from './components/BackupRestore';
import AuthScreen from './components/AuthScreen';
import AdminPanel from './components/AdminPanel';
import SettingsPanel from './components/SettingsPanel';
import CustomerDashboard from './components/CustomerDashboard';

export default function App() {
  // Database States
  const [books, setBooks] = useState<Book[]>(() => getStoredData().books);
  const [members, setMembers] = useState<Member[]>(() => getStoredData().members);
  const [borrows, setBorrows] = useState<Borrow[]>(() => getStoredData().borrows);
  const [logs, setLogs] = useState<SystemLog[]>(() => getStoredData().logs);
  const [license, setLicense] = useState<LicenseInfo | null>(() => getStoredData().license);
  const [users, setUsers] = useState<User[]>(() => getStoredData().users);
  const [settings, setSettings] = useState<AppSettings>(() => getStoredData().settings);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Layout States
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  const handleChangeFineRate = (rate: number) => {
    const updatedSettings = { ...settings, dailyFineRate: rate };
    setSettings(updatedSettings);
    saveToStorage('lib_settings', updatedSettings);
    
    // Also sync existing borrows with new rate
    const todayStr = '2026-07-16';
    const updatedBorrows = syncBorrowings(borrows, todayStr, rate);
    setBorrows(updatedBorrows);
    saveToStorage('lib_borrows', updatedBorrows);

    addLog('SİSTEM_AYARI', `Günlük gecikme ceza ücreti ${rate} TL olarak güncellendi.`);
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

  const handleUpdateUserPhoto = (photoBase64: string) => {
    if (!currentUser) return;
    const updatedUser = { ...currentUser, photo: photoBase64 };
    setCurrentUser(updatedUser);
    
    // Also update this user in the list of users
    const updatedUsers = users.map(u => u.id === currentUser.id ? updatedUser : u);
    setUsers(updatedUsers);
    saveToStorage('lib_users', updatedUsers);
    
    addLog('PROFİL_GÜNCELLEME', `"${currentUser.name}" profil fotoğrafını güncelledi.`);
  };

  const handleDeleteUser = (id: string) => {
    const userToDelete = users.find(u => u.id === id);
    if (!userToDelete) return;
    const updated = users.filter(u => u.id !== id);
    setUsers(updated);
    saveToStorage('lib_users', updated);
    addLog('KULLANICI_SİLME', `"${userToDelete.name}" kullanıcısı sistemden silindi.`);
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
    const finalFine = daysLate > 0 ? daysLate * settings.dailyFineRate : 0;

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

  // Bulk Return Loans Handler
  const handleBulkReturn = (borrowIds: string[]) => {
    const returnDateStr = new Date().toISOString().split('T')[0];
    let updatedBooks = [...books];
    let returnCount = 0;

    const updatedBorrows = borrows.map(b => {
      if (borrowIds.includes(b.id) && b.returnDate === null) {
        returnCount++;
        const daysLate = getDaysDifference(b.dueDate, returnDateStr);
        const finalFine = daysLate > 0 ? daysLate * settings.dailyFineRate : 0;
        
        // Restore book stock
        updatedBooks = updatedBooks.map(bk => bk.id === b.bookId ? { ...bk, availableStock: Math.min(bk.totalStock, bk.availableStock + 1) } : bk);
        
        return {
          ...b,
          returnDate: returnDateStr,
          status: 'Returned' as const,
          fine: finalFine
        };
      }
      return b;
    });

    if (returnCount === 0) return;

    setBooks(updatedBooks);
    setBorrows(updatedBorrows);
    saveToStorage('lib_books', updatedBooks);
    saveToStorage('lib_borrows', updatedBorrows);
    addLog('İADE_ALMA', `${returnCount} adet kitap toplu olarak iade alındı.`);
  };

  // Edit Borrow Handler
  const handleEditBorrow = (updatedBorrow: Borrow) => {
    const originalBorrow = borrows.find(b => b.id === updatedBorrow.id);
    if (!originalBorrow) return;

    // Adjust books stock based on active -> returned status changes
    let updatedBooks = [...books];
    const wasReturned = originalBorrow.returnDate !== null;
    const isNowReturned = updatedBorrow.returnDate !== null;

    if (!wasReturned && isNowReturned) {
      // Transitioned to returned: increase stock
      updatedBooks = books.map(b => b.id === updatedBorrow.bookId ? { ...b, availableStock: Math.min(b.totalStock, b.availableStock + 1) } : b);
    } else if (wasReturned && !isNowReturned) {
      // Transitioned back to active (not returned): decrease stock
      updatedBooks = books.map(b => b.id === updatedBorrow.bookId ? { ...b, availableStock: Math.max(0, b.availableStock - 1) } : b);
    }

    const updatedBorrows = borrows.map(b => b.id === updatedBorrow.id ? updatedBorrow : b);

    setBooks(updatedBooks);
    setBorrows(updatedBorrows);
    saveToStorage('lib_books', updatedBooks);
    saveToStorage('lib_borrows', updatedBorrows);
    addLog('ÖDÜNÇ_DÜZENLEME', `"${updatedBorrow.bookTitle}" ödünç işlemi güncellendi (Üye: ${updatedBorrow.memberName}).`);
  };

  // Delete Multiple Borrows Handler
  const handleDeleteBorrows = (borrowIds: string[]) => {
    // Collect active borrows that are being deleted to restore stock
    const activeDeletedBorrows = borrows.filter(b => borrowIds.includes(b.id) && b.returnDate === null);
    
    // For each active deleted borrow, restore book stock
    let updatedBooks = [...books];
    activeDeletedBorrows.forEach(borrow => {
      updatedBooks = updatedBooks.map(b => b.id === borrow.bookId ? { ...b, availableStock: Math.min(b.totalStock, b.availableStock + 1) } : b);
    });

    const updatedBorrows = borrows.filter(b => !borrowIds.includes(b.id));

    setBooks(updatedBooks);
    setBorrows(updatedBorrows);
    saveToStorage('lib_books', updatedBooks);
    saveToStorage('lib_borrows', updatedBorrows);
    addLog('ÖDÜNÇ_SİLME', `${borrowIds.length} adet ödünç verme hareketi silindi.`);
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
  const getNavItems = () => {
    const items = [
      { id: 'dashboard', label: 'Gösterge Paneli', icon: LayoutDashboard },
      { id: 'books', label: 'Kitap Yönetimi', icon: BookOpen },
      { id: 'members', label: 'Üye Kayıt & Yönetim', icon: Users },
      { id: 'borrows', label: 'Ödünç & İade', icon: ArrowRightLeft },
      { id: 'scanner', label: 'Barkod Okuyucu', icon: BarcodeIcon },
      { id: 'reporting', label: 'Detaylı Raporlama', icon: BarChart3 },
    ];

    if (currentUser?.role === 'Admin' || currentUser?.role === 'Görevli') {
      items.push({ id: 'settings', label: 'Sistem Ayarları', icon: Settings });
    }

    if (currentUser?.role === 'Admin') {
      items.push({ id: 'admin_panel', label: 'Kullanıcı Yönetimi', icon: Shield });
      items.push({ id: 'backup', label: 'Yedekleme & Yükleme', icon: RefreshCw });
    }

    return items;
  };

  const navItems = getNavItems();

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
                <span>Sistem Durumu</span>
              </div>
              <p className="text-[10px] text-emerald-400 mt-0.5 font-mono font-bold uppercase">
                AKTİF
              </p>
            </div>

            {/* Interactive User Profile Widget */}
            <div className="flex items-center gap-2.5 px-3 py-2 bg-slate-900/40 border border-slate-700/40 rounded-xl mb-1">
              <div className="relative group w-9 h-9 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-white overflow-hidden shrink-0">
                {currentUser?.photo ? (
                  <img src={currentUser.photo} alt="Profil" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <span className="font-bold text-xs uppercase">{currentUser?.name.charAt(0)}</span>
                )}
                {/* File Upload Overlay */}
                <label className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer">
                  <Camera size={12} className="text-white animate-pulse" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          const base64String = reader.result as string;
                          handleUpdateUserPhoto(base64String);
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                  />
                </label>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-200 truncate">{currentUser?.name}</p>
                <p className="text-[10px] text-slate-400 truncate font-medium">{currentUser?.role === 'Admin' ? 'Yönetici' : currentUser?.role}</p>
              </div>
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
                    settings={settings}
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
                    onBulkReturn={handleBulkReturn}
                    onEditBorrow={handleEditBorrow}
                    onDeleteBorrows={handleDeleteBorrows}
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
                    settings={settings}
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
                {activeTab === 'settings' && (
                  <SettingsPanel
                    panelTitle={panelTitle}
                    panelSubtitle={panelSubtitle}
                    onChangePanelTitle={handleChangePanelTitle}
                    themeColor={themeColor}
                    onChangeTheme={handleChangeTheme}
                    settings={settings}
                    onChangeFineRate={handleChangeFineRate}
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
                    settings={settings}
                    onChangeFineRate={handleChangeFineRate}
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
    </div>
  );
}
