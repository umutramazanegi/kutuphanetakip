/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  LayoutDashboard, BookOpen, Users, ArrowRightLeft, Barcode as BarcodeIcon, BarChart3, 
  RefreshCw, LogOut, Menu, X, Shield, Settings, Terminal, Info, Camera, MapPin, UserCheck, ShieldCheck, CalendarClock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Book, Member, Borrow, LicenseInfo, SystemLog, User, AppSettings } from './types';
import { 
  fetchAllData, syncToDB, updateUserInDB, 
  createLog, getDaysDifference, syncBorrowings, saveToStorage, getStoredData,
  getMe, getLicenseStatus, getPublicSite, logout as apiLogout
} from './utils/libraryHelpers';
import LicenseBanner from './components/LicenseBanner';
import LicenseLock from './components/LicenseLock';
import SecurityPanel from './components/SecurityPanel';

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
import ShelfLabelPrinter from './components/ShelfLabelPrinter';
import ProfilePanel from './components/ProfilePanel';
import LicenseRenewal from './components/LicenseRenewal';
import UpgradeModal from './components/UpgradeModal';
import { setPlanContext, planHas, guardFeature } from './utils/planGate';

export default function App() {
  // Database States
  const [books, setBooks] = useState<Book[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [borrows, setBorrows] = useState<Borrow[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [license, setLicense] = useState<LicenseInfo | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<AppSettings>({ dailyFineRate: 5.0 });
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [licenseStatus, setLicenseStatus] = useState<any | null>(null);
  const [institution, setInstitution] = useState<any | null>(null);
  const [booting, setBooting] = useState(true);
  const [superAdminPath, setSuperAdminPath] = useState<string>('');

  // Oturum belirteci varsa otomatik giriş yap
  React.useEffect(() => {
    (async () => {
      try {
        const me = await getMe();
        if (me?.user) {
          setCurrentUser({ ...me.user, role: (me.user.role || '').trim() as any });
          setLicenseStatus(me.license || null);
          setInstitution(me.institution || null);
          if (me.superAdminPath) setSuperAdminPath(me.superAdminPath);
        }
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  const refreshLicense = async () => {
    const st = await getLicenseStatus();
    if (st) setLicenseStatus(st);
  };

  // Lisans bağlamını (özellikler + paket adı + WhatsApp) küresel kapıya aktar
  React.useEffect(() => {
    setPlanContext({
      features: (licenseStatus?.features as string[]) || [],
      planName: licenseStatus?.planName || '',
    });
  }, [licenseStatus]);

  React.useEffect(() => {
    getPublicSite().then((site) => {
      if (site?.whatsapp?.number) setPlanContext({ whatsapp: site.whatsapp.number });
    });
  }, []);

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

  // Fetch tenant data when user logs in
  React.useEffect(() => {
    if (currentUser) {
      const loadTenantData = async () => {
        try {
          const tid = currentUser.tenantId || 'T1';
          const role = (currentUser.role || '').trim();
          const email = (currentUser.email || '').trim();
          const data = await fetchAllData(tid, role, email);
          setBooks(data.books || []);
          setMembers(data.members || []);
          setBorrows(data.borrows || []);
          setLogs(data.logs || []);
          setLicense(data.license || null);
          setUsers(data.users || []);
          setSettings(data.settings || { dailyFineRate: 5.0 });
        } catch (err) {
          console.error("Tenant data load failed:", err);
        }
      };
      loadTenantData();
    }
  }, [currentUser?.id]);

  // Orphaned Borrows Cleanup (Clean records of deleted members)
  React.useEffect(() => {
    const memberIds = new Set(members.map(m => m.id));
    const orphanedBorrows = borrows.filter(b => !memberIds.has(b.memberId));
    
    if (orphanedBorrows.length > 0) {
      // Restore stock for orphaned active borrows before deleting them
      let updatedBooks = [...books];
      const orphanedActive = orphanedBorrows.filter(b => b.returnDate === null);
      
      if (orphanedActive.length > 0) {
        orphanedActive.forEach(borrow => {
          updatedBooks = updatedBooks.map(bk => bk.id === borrow.bookId ? { ...bk, availableStock: Math.min(bk.totalStock, bk.availableStock + 1) } : bk);
        });
        setBooks(updatedBooks);
        saveToStorage('lib_books', updatedBooks);
      }
      
      const cleanedBorrows = borrows.filter(b => memberIds.has(b.memberId));
      setBorrows(cleanedBorrows);
      saveToStorage('lib_borrows', cleanedBorrows);
    }
  }, []);

  // Log generator helper
  const addLog = (action: string, details: string) => {
    const operator = currentUser ? currentUser.name : 'Sistem Yöneticisi';
    const newLog = createLog(action, operator, details);
    const updated = [newLog, ...logs];
    setLogs(updated);
    saveToStorage('lib_logs', updated);
  };

  // Panel title change handler
  const handleChangePanelTitle = async (title: string, subtitle: string, photo?: string) => {
    if (currentUser?.role?.trim() === 'Admin') {
      setPanelTitle(title);
      setPanelSubtitle(subtitle);
      localStorage.setItem('lib_panel_title', title);
      localStorage.setItem('lib_panel_subtitle', subtitle);
      
      if (photo !== undefined) {
        const updatedSettings = { ...settings, photo };
        setSettings(updatedSettings);
        syncToDB('settings', updatedSettings, currentUser?.tenantId);
      }
    }

    if (currentUser) {
      const updatedUser: User = {
        ...currentUser,
        panelTitle: title,
        panelSubtitle: subtitle,
        photo: photo !== undefined ? photo : currentUser.photo
      };
      setCurrentUser(updatedUser);
      const updatedUsers = users.map(u => u.id === currentUser.id ? updatedUser : u);
      setUsers(updatedUsers);
      updateUserInDB(currentUser.id, updatedUser);
    }
    
    addLog('SİSTEM_AYARI', `"${currentUser?.name || 'Kullanıcı'}" panel başlığı ve görünümünü güncelledi.`);
  };

  const handleChangeTheme = (color: string) => {
    setThemeColor(color);
    localStorage.setItem('lib_theme_color', color);
    addLog('SİSTEM_AYARI', `Sistem renk paleti "${color.toUpperCase()}" olarak güncellendi.`);
  };

  const handleChangeFineRate = (rate: number) => {
    if (currentUser?.role?.trim() !== 'Admin') return;
    
    const updatedSettings = { ...settings, dailyFineRate: rate };
    setSettings(updatedSettings);
    syncToDB('settings', updatedSettings, currentUser?.tenantId);
    
    // Also sync existing borrows with new rate
    const todayStr = new Date().toISOString().split('T')[0];
    const updatedBorrows = syncBorrowings(borrows, todayStr, rate);
    setBorrows(updatedBorrows);
    syncToDB('borrows', updatedBorrows, currentUser?.tenantId);

    addLog('SİSTEM_AYARI', `Günlük gecikme ceza ücreti ${rate} TL olarak güncellendi.`);
  };

  // User Handlers
  const handleAddUser = (newUser: User) => {
    const role = String(newUser.role || '').trim();
    if (role === 'Admin' || role === 'Görevli') {
      const maxStaff = licenseStatus?.maxStaff;
      const staffCount = users.filter((u) => {
        const r = String(u.role || '').trim();
        return (r === 'Admin' || r === 'Görevli') && (u.active ?? 1) === 1;
      }).length;
      if (maxStaff != null && staffCount >= maxStaff) {
        window.alert(`${licenseStatus?.planName || 'Mevcut'} paketinde en fazla ${maxStaff} personel (yönetici/görevli) yetkilendirebilirsiniz. Üst pakete geçmek için bizimle iletişime geçin.`);
        return;
      }
    }
    const updated = [newUser, ...users];
    setUsers(updated);
    syncToDB('users', updated, currentUser?.tenantId);
    addLog('KULLANICI_EKLEME', `"${newUser.name}" (${newUser.role}) isimli yeni kullanıcı sisteme eklendi.`);
  };

  const handleEditUser = (updatedUser: User) => {
    const updated = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    setUsers(updated);
    updateUserInDB(updatedUser.id, updatedUser);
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
    updateUserInDB(currentUser.id, updatedUser);
    
    addLog('PROFİL_GÜNCELLEME', `"${currentUser.name}" profil fotoğrafını güncelledi.`);
  };

  const handleDeleteUser = (id: string) => {
    const userToDelete = users.find(u => u.id === id);
    if (!userToDelete) return;
    const updated = users.filter(u => u.id !== id);
    setUsers(updated);
    syncToDB('users', updated, currentUser?.tenantId);
    addLog('KULLANICI_SİLME', `"${userToDelete.name}" kullanıcısı sistemden silindi.`);
  };

  // Book Handlers
  const handleAddBook = (newBook: Book) => {
    const maxB = licenseStatus?.maxBooks;
    if (maxB != null && books.length >= maxB) {
      window.alert(`${licenseStatus?.planName || 'Mevcut'} paketinde en fazla ${maxB} kitap ekleyebilirsiniz. Üst pakete geçmek için bizimle iletişime geçin.`);
      return;
    }
    const updated = [newBook, ...books];
    setBooks(updated);
    syncToDB('books', updated, currentUser?.tenantId);
    addLog('KİTAP_EKLEME', `"${newBook.title}" (Yazar: ${newBook.author}) isimli yeni kitap envantere kaydedildi.`);
  };

  const handleEditBook = (updatedBook: Book) => {
    const updated = books.map(b => b.id === updatedBook.id ? updatedBook : b);
    setBooks(updated);
    syncToDB('books', updated, currentUser?.tenantId);
    addLog('KİTAP_GÜNCELLEME', `"${updatedBook.title}" isimli kitabın envanter bilgileri ve stok adedi güncellendi.`);
  };

  const handleDeleteBook = (id: string) => {
    const book = books.find(b => b.id === id);
    if (!book) return;

    const updated = books.filter(b => b.id !== id);
    setBooks(updated);
    syncToDB('books', updated, currentUser?.tenantId);
    addLog('KİTAP_SİLME', `"${book.title}" isimli kitap kütüphane envanterinden tamamen kaldırıldı.`);
  };

  // Member Handlers
  const handleAddMember = (newMember: Member) => {
    const maxM = licenseStatus?.maxMembers;
    if (maxM != null && members.length >= maxM) {
      window.alert(`${licenseStatus?.planName || 'Mevcut'} paketinde en fazla ${maxM} üye kaydı oluşturabilirsiniz. Üst pakete geçmek için bizimle iletişime geçin.`);
      return;
    }
    const updated = [newMember, ...members];
    setMembers(updated);
    syncToDB('members', updated, currentUser?.tenantId);
    addLog('ÜYE_KAYIT', `"${newMember.name} ${newMember.surname}" isimli yeni üye kaydı tamamlandı.`);
  };

  const handleEditMember = (updatedMember: Member) => {
    const updated = members.map(m => m.id === updatedMember.id ? updatedMember : m);
    setMembers(updated);
    syncToDB('members', updated, currentUser?.tenantId);
    addLog('ÜYE_GÜNCELLEME', `"${updatedMember.name} ${updatedMember.surname}" üyesinin iletişim ve hesap bilgileri güncellendi.`);
  };

  const handleDeleteMember = (id: string) => {
    const member = members.find(m => m.id === id);
    if (!member) return;

    const memberAllBorrows = borrows.filter(b => b.memberId === id);
    const memberActiveBorrows = memberAllBorrows.filter(b => b.returnDate === null);

    // 1. Update Members
    const updatedMembers = members.filter(m => m.id !== id);
    setMembers(updatedMembers);
    syncToDB('members', updatedMembers, currentUser?.tenantId);

    // 2. Update Borrows
    const updatedBorrows = borrows.filter(b => b.memberId !== id);
    setBorrows(updatedBorrows);
    syncToDB('borrows', updatedBorrows, currentUser?.tenantId);

    // 3. Update Books stock if needed
    if (memberActiveBorrows.length > 0) {
      const updatedBooks = books.map(book => {
        const borrowsToRestore = memberActiveBorrows.filter(b => b.bookId === book.id);
        if (borrowsToRestore.length > 0) {
          return { 
            ...book, 
            availableStock: Math.min(book.totalStock, book.availableStock + borrowsToRestore.length) 
          };
        }
        return book;
      });
      setBooks(updatedBooks);
      syncToDB('books', updatedBooks, currentUser?.tenantId);
    }

    addLog('ÜYE_SİLME', `"${member.name} ${member.surname}" isimli üyenin kayıt hesabı ve ${memberAllBorrows.length} adet ödünç kaydı silindi.`);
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

    const updatedBorrows = [newBorrow, ...borrows];
    const updatedBooks = books.map(b => b.id === bookId ? { ...b, availableStock: b.availableStock - 1 } : b);

    setBorrows(updatedBorrows);
    setBooks(updatedBooks);
    
    syncToDB('borrows', updatedBorrows, currentUser?.tenantId);
    syncToDB('books', updatedBooks, currentUser?.tenantId);
    
    addLog('ÖDÜNÇ_VERME', `"${book.title}" kitabı, "${member.name} ${member.surname}" isimli üyeye ödünç verildi.`);
  };

  // Return Loan Handler
  const handleReturn = (borrowId: string) => {
    const borrow = borrows.find(b => b.id === borrowId);
    if (!borrow) return;

    const returnDateStr = new Date().toISOString().split('T')[0];
    const daysLate = getDaysDifference(borrow.dueDate, returnDateStr);
    const finalFine = daysLate > 0 ? daysLate * (settings?.dailyFineRate ?? 5.0) : 0;

    const updatedBorrows = borrows.map(b => b.id === borrowId ? {
      ...b,
      returnDate: returnDateStr,
      status: 'Returned' as const,
      fine: finalFine
    } : b);

    const updatedBooks = books.map(b => b.id === borrow.bookId ? { 
      ...b, 
      availableStock: Math.min(b.totalStock, b.availableStock + 1) 
    } : b);

    setBorrows(updatedBorrows);
    setBooks(updatedBooks);
    
    syncToDB('borrows', updatedBorrows, currentUser?.tenantId);
    syncToDB('books', updatedBooks, currentUser?.tenantId);
    
    addLog('İADE_ALMA', `"${borrow.bookTitle}" isimli kitap, "${borrow.memberName}" üyesinden iade alındı. Tahsil edilen ceza: ${finalFine} TL.`);
  };

  // Bulk Return Loans Handler
  const handleBulkReturn = (borrowIds: string[]) => {
    if (!borrowIds || borrowIds.length === 0) return;
    
    const returnDateStr = new Date().toISOString().split('T')[0];
    let returnCount = 0;
    const bookRestorations: Record<string, number> = {};

    const updatedBorrows = borrows.map(b => {
      if (borrowIds.includes(b.id) && b.returnDate === null) {
        returnCount++;
        const daysLate = getDaysDifference(b.dueDate, returnDateStr);
        const finalFine = daysLate > 0 ? daysLate * settings.dailyFineRate : 0;
        
        bookRestorations[b.bookId] = (bookRestorations[b.bookId] || 0) + 1;
        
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

    const updatedBooks = books.map(book => {
      if (bookRestorations[book.id]) {
        return {
          ...book,
          availableStock: Math.min(book.totalStock, book.availableStock + bookRestorations[book.id])
        };
      }
      return book;
    });

    setBorrows(updatedBorrows);
    setBooks(updatedBooks);
    
    syncToDB('borrows', updatedBorrows, currentUser?.tenantId);
    syncToDB('books', updatedBooks, currentUser?.tenantId);
    
    addLog('İADE_ALMA', `${returnCount} adet kitap toplu olarak iade alındı.`);
  };

  // Edit Borrow Handler
  const handleEditBorrow = (updatedBorrow: Borrow) => {
    const originalBorrow = borrows.find(b => b.id === updatedBorrow.id);
    if (!originalBorrow) return;

    const updatedBorrows = borrows.map(b => b.id === updatedBorrow.id ? updatedBorrow : b);
    
    // Adjust books stock based on active -> returned status changes
    const wasReturned = originalBorrow.returnDate !== null;
    const isNowReturned = updatedBorrow.returnDate !== null;

    if (wasReturned !== isNowReturned) {
      const stockChange = isNowReturned ? 1 : -1;
      const updatedBooks = books.map(b => 
        b.id === updatedBorrow.bookId 
          ? { 
              ...b, 
              availableStock: Math.max(0, Math.min(b.totalStock, b.availableStock + stockChange)) 
            } 
          : b
      );
      setBooks(updatedBooks);
      syncToDB('books', updatedBooks, currentUser?.tenantId);
    }

    setBorrows(updatedBorrows);
    syncToDB('borrows', updatedBorrows, currentUser?.tenantId);
    addLog('ÖDÜNÇ_DÜZENLEME', `"${updatedBorrow.bookTitle}" ödünç işlemi güncellendi (Üye: ${updatedBorrow.memberName}).`);
  };

  // Delete Multiple Borrows Handler
  const handleDeleteBorrows = (borrowIds: string[]) => {
    if (!borrowIds || borrowIds.length === 0) return;

    const borrowsToDelete = borrows.filter(b => borrowIds.includes(b.id));
    const activeBorrowsToDelete = borrowsToDelete.filter(b => b.returnDate === null);

    // 1. Update Borrows
    const updatedBorrows = borrows.filter(b => !borrowIds.includes(b.id));
    setBorrows(updatedBorrows);
    syncToDB('borrows', updatedBorrows, currentUser?.tenantId);

    // 2. Update Books stock if needed
    if (activeBorrowsToDelete.length > 0) {
      const bookRestorations: Record<string, number> = {};
      activeBorrowsToDelete.forEach(b => {
        bookRestorations[b.bookId] = (bookRestorations[b.bookId] || 0) + 1;
      });

      const updatedBooks = books.map(book => {
        if (bookRestorations[book.id]) {
          return {
            ...book,
            availableStock: Math.min(book.totalStock, book.availableStock + bookRestorations[book.id])
          };
        }
        return book;
      });
      setBooks(updatedBooks);
      syncToDB('books', updatedBooks, currentUser?.tenantId);
    }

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

    syncToDB('books', restoredData.books, currentUser?.tenantId);
    syncToDB('members', restoredData.members, currentUser?.tenantId);
    syncToDB('borrows', restoredData.borrows, currentUser?.tenantId);
    syncToDB('logs', restoredData.logs, currentUser?.tenantId);
    if (restoredData.license) {
      syncToDB('license', restoredData.license, currentUser?.tenantId);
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
    syncToDB('logs', updatedLogs, currentUser?.tenantId);
  };

  const handleRestoreUserPanel = (panelData: {
    panelTitle?: string;
    panelSubtitle?: string;
    photo?: string;
    themeColor?: string;
    dailyFineRate?: number;
    userLogs?: SystemLog[];
  }) => {
    if (!currentUser) return;

    const updatedUser: User = {
      ...currentUser,
      panelTitle: panelData.panelTitle || currentUser.panelTitle,
      panelSubtitle: panelData.panelSubtitle || currentUser.panelSubtitle,
      photo: panelData.photo !== undefined ? panelData.photo : currentUser.photo
    };
    setCurrentUser(updatedUser);

    const updatedUsers = users.map(u => u.id === currentUser.id ? updatedUser : u);
    setUsers(updatedUsers);
    updateUserInDB(currentUser.id, updatedUser);

    if (panelData.themeColor) {
      setThemeColor(panelData.themeColor);
      localStorage.setItem('lib_theme_color', panelData.themeColor);
    }

    if (currentUser.role.trim() === 'Admin') {
      if (panelData.panelTitle) {
        setPanelTitle(panelData.panelTitle);
        localStorage.setItem('lib_panel_title', panelData.panelTitle);
      }
      if (panelData.panelSubtitle) {
        setPanelSubtitle(panelData.panelSubtitle);
        localStorage.setItem('lib_panel_subtitle', panelData.panelSubtitle);
      }
      if (panelData.photo !== undefined) {
        const updatedSettings = { ...settings, photo: panelData.photo };
        setSettings(updatedSettings);
        syncToDB('settings', updatedSettings, currentUser?.tenantId);
      }
    }

    addLog('YEDEK_YÜKLEME', `"${currentUser.name}" kendi kullanıcı panelini yedekten geri yükledi.`);
  };

  // Active loan check lists for deletions checks
  const activeBorrowedBookIds = borrows.filter(b => b.returnDate === null).map(b => b.bookId);

  // Logout helper
  const handleLogout = () => {
    apiLogout();
    addLog('KULLANICI_ÇIKIŞ', `"${currentUser?.name}" sistem oturumunu kapattı.`);
    setCurrentUser(null);
    setLicenseStatus(null);
    setInstitution(null);
    setActiveTab('dashboard');
  };

  // Custom login handler to set default tab dynamically based on role
  const handleLogin = (user: User) => {
    const normalizedUser = { 
      ...user, 
      role: (user.role || '').trim() as any,
      tenantId: user.tenantId || 'T1'
    };
    setCurrentUser(normalizedUser);
    (async () => {
      const me = await getMe();
      if (me?.license) setLicenseStatus(me.license);
      if (me?.institution) setInstitution(me.institution);
      if (me?.superAdminPath) setSuperAdminPath(me.superAdminPath);
    })();
    if (normalizedUser.role === 'Admin') {
      setActiveTab('admin_panel');
    } else {
      setActiveTab('dashboard');
    }
  };

  // Boot: oturum kontrolü sürüyor
  if (booting) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center">
        <div className="animate-pulse text-sm tracking-wide">Yükleniyor…</div>
      </div>
    );
  }

  // If no user is logged in, show the login screen
  if (!currentUser) {
    return <AuthScreen onLogin={handleLogin} />;
  }

  // Lisans / askıya alma kontrolü
  const instSuspended = institution && institution.active === 0;
  const licenseExpired = licenseStatus?.expired === true;
  if ((licenseExpired || instSuspended) && currentUser.role !== 'super_admin') {
    return (
      <LicenseLock
        institutionName={institution?.name || currentUser.panelTitle || 'Kurum'}
        institutionEmail={institution?.email || currentUser.email}
        institutionCode={institution?.code || ''}
        suspended={!!instSuspended}
        onLogout={handleLogout}
      />
    );
  }

  // Active navigation items mapping
  const getNavItems = () => {
    // Normalizasyon: Boşlukları temizle ve tip kontrolü yap
    const rawRole = currentUser?.role || '';
    const role = rawRole.trim();
    
    // Base items for all authenticated users
    const items = [
      { id: 'dashboard', label: 'Gösterge Paneli', icon: LayoutDashboard },
    ];

    // Management items for Admin and Officers
    const isSuper = role === 'super_admin';
    const isAdmin = role === 'Admin' || isSuper;
    const isStaff = role === 'Görevli';
    const isCustomer = role === 'Müşteri';

    if (isAdmin || isStaff) {
      items.push(
        { id: 'books', label: 'Kitap Yönetimi', icon: BookOpen },
        { id: 'shelves', label: 'Raf Etiketleri (PDF)', icon: MapPin },
        { id: 'members', label: 'Üye Kayıt & Yönetim', icon: Users },
        { id: 'borrows', label: 'Ödünç & İade', icon: ArrowRightLeft },
        { id: 'scanner', label: 'Barkod Okuyucu', icon: BarcodeIcon },
        { id: 'reporting', label: 'Raporlama ve Analiz', icon: BarChart3 }
      );
    }

    // Customer specific portal
    if (isCustomer) {
      items.push({ id: 'customer_portal', label: 'Müşteri Kartım', icon: UserCheck });
    }

    // Settings and Backup are visible to all (BackupRestore component handles internal restrictions)
    items.push(
      { id: 'settings', label: 'Sistem Ayarları', icon: Settings },
      { id: 'security', label: 'Güvenlik (2FA)', icon: ShieldCheck }
    );

    // Lisans & Yenileme talebi (süper admin hariç tüm kurum kullanıcıları)
    if (!isSuper) {
      items.push({ id: 'license', label: 'Lisans & Yenileme', icon: CalendarClock });
    }

    items.push({ id: 'backup', label: 'Yedekleme & Geri Yükleme', icon: RefreshCw });

    // Kullanıcı Yönetimi yalnızca KURUM yöneticisi için; süper admin için tek panel yeterli
    if (isAdmin && !isSuper) {
      items.push({ id: 'admin_panel', label: 'Kullanıcı Yönetimi', icon: Shield });
    }

    // Süper Admin paneli (yalnızca SaaS işletmecisi)
    if (isSuper) {
      items.push({ id: 'super_admin_link', label: 'Süper Admin Paneli', icon: Shield });
    }

    return items;
  };

  const navItems = getNavItems();

  const activePanelTitle = currentUser?.panelTitle || panelTitle;
  const activePanelSubtitle = currentUser?.panelSubtitle || panelSubtitle;
  const activePhoto = currentUser?.photo || settings.photo;

  return (
    <div id="app-main-layout" className="min-h-screen bg-[#F1F5F9] text-slate-800 flex flex-col font-sans selection:bg-primary-500 selection:text-white">

      {licenseStatus?.level === 'warning' && (
        <LicenseBanner daysLeft={licenseStatus.daysLeft} institutionCode={institution?.code} />
      )}

      {/* Top Header Navigation (Mobile Only) */}
      <header className="md:hidden flex items-center justify-between px-5 py-4 bg-[#1E293B] border-b border-slate-700 sticky top-0 z-40">
        <div className="flex items-center gap-2">
          {activePhoto ? (
            <div className="w-8 h-8 rounded-lg overflow-hidden border border-slate-700">
              <img src={activePhoto} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div className="p-1.5 bg-primary-500 rounded-lg text-white font-bold">
              <BookOpen size={18} />
            </div>
          )}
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
              {activePhoto ? (
                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-slate-700">
                  <img src={activePhoto} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
              ) : (
                <div className="p-2.5 bg-primary-500 rounded-lg text-white font-bold text-lg leading-none shadow-md shadow-primary-500/10 min-w-10 text-center uppercase">
                  {activePanelTitle.charAt(0) || 'L'}
                </div>
              )}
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
                      if (item.id === 'super_admin_link') {
                        window.location.href = superAdminPath ? '/' + superAdminPath : '/giris';
                        return;
                      }
                      if (item.id === 'shelves' && !planHas('pdf_labels')) {
                        guardFeature('pdf_labels', 'PDF barkod & raf etiketi basımı', () => {});
                        return;
                      }
                      if (item.id === 'reporting' && !planHas('reports')) {
                        guardFeature('reports', 'Detaylı istatistik ve raporlar', () => {});
                        return;
                      }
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
                <p className="text-[10px] text-slate-400 truncate font-medium">{currentUser?.role?.trim() === 'super_admin' ? 'Süper Yönetici' : currentUser?.role?.trim() === 'Admin' ? 'Yönetici' : currentUser?.role}</p>
              </div>
            </div>

            <button
              onClick={() => {
                setActiveTab('profile');
                setMobileMenuOpen(false);
              }}
              className={`w-full py-2 rounded-xl text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer border ${
                activeTab === 'profile'
                  ? 'bg-primary-600/20 text-primary-300 border-primary-500/30'
                  : 'bg-white/5 text-slate-300 border-slate-700/50 hover:bg-white/10'
              }`}
            >
              <UserCheck size={13} />
              Hesabım
            </button>

            <button
              onClick={handleLogout}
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
                {activeTab === 'profile' && (
                  <ProfilePanel
                    user={currentUser}
                    onUpdated={(u) => {
                      setCurrentUser((prev) => (prev ? { ...prev, ...u, role: (u.role || prev.role) as any } : u));
                      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, ...u } : x)));
                    }}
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
                {activeTab === 'shelves' && (
                  <ShelfLabelPrinter 
                    books={books} 
                    onBack={() => setActiveTab('books')}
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
                    showLogs={currentUser?.role?.trim() === 'super_admin'}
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
                    currentUser={currentUser}
                    panelTitle={activePanelTitle}
                    panelSubtitle={activePanelSubtitle}
                    themeColor={themeColor}
                    settings={settings}
                    onRestore={handleRestoreBackup}
                    onRestoreUserPanel={handleRestoreUserPanel}
                  />
                )}
                {activeTab === 'settings' && (
                  <SettingsPanel
                    panelTitle={activePanelTitle}
                    panelSubtitle={activePanelSubtitle}
                    panelPhoto={activePhoto}
                    onChangePanelTitle={handleChangePanelTitle}
                    themeColor={themeColor}
                    onChangeTheme={handleChangeTheme}
                    settings={settings}
                    onChangeFineRate={handleChangeFineRate}
                    isAdmin={currentUser?.role?.trim() === 'Admin' || currentUser?.role?.trim() === 'super_admin'}
                  />
                )}
                {activeTab === 'security' && <SecurityPanel />}
                {activeTab === 'license' && (
                  <LicenseRenewal
                    institutionCode={institution?.code}
                    licenseStatus={licenseStatus}
                    onSubmitted={refreshLicense}
                  />
                )}
                {activeTab === 'customer_portal' && currentUser?.role?.trim() === 'Müşteri' && (
                  <CustomerDashboard
                    user={currentUser}
                    borrows={borrows}
                    books={books}
                    onLogout={() => {
                      addLog('KULLANICI_ÇIKIŞ', `"${currentUser.name}" sistem oturumunu kapattı.`);
                      setCurrentUser(null);
                    }}
                  />
                )}
                {activeTab === 'admin_panel' && (currentUser?.role?.trim() === 'Admin' || currentUser?.role?.trim() === 'super_admin') && (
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
                    tenantId={currentUser.tenantId}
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
      <UpgradeModal />
    </div>
  );
}
