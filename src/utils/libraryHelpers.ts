/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Book, Member, Borrow, LicenseInfo, SystemLog, User, AppSettings } from '../types';

// Valid licenses mapping
export const VALID_LICENSES: Record<string, { type: LicenseInfo['type']; owner: string; durationDays: number }> = {
  'KUTUPHANE-2026-PRO': { type: 'Pro', owner: 'Umut Ramazan (Geliştirici)', durationDays: 365 },
  'KUTUPHANE-DEMO-ANAHTAR': { type: 'Demo', owner: 'Demo Kullanıcı', durationDays: 30 },
  'LİSANS-STANDART-XYZ': { type: 'Standard', owner: 'Merkez Kütüphane', durationDays: 180 },
  'POLIMERSOFT-KUTUPHANE-99': { type: 'TAM', owner: 'Polimersoft', durationDays: 1460 }
};

// Initial Users list
const INITIAL_USERS: User[] = [
  {
    id: 'U1',
    name: 'Sistem Yöneticisi',
    email: 'admin@kutuphane.com',
    password: 'admin',
    role: 'Admin',
    licenseDuration: 'Sınırsız',
    licenseStartDate: '2026-01-01',
    licenseEndDate: '2036-01-01',
    panelTitle: 'LIBRA-PRO',
    panelSubtitle: 'Otomasyon Paneli'
  },
  {
    id: 'U2',
    name: 'Canan Görevli',
    email: 'canan@kutuphane.com',
    password: 'staff',
    role: 'Görevli',
    licenseDuration: '3 Aylık',
    licenseStartDate: '2026-05-16',
    licenseEndDate: '2026-08-16',
    panelTitle: 'LIBRA-PRO',
    panelSubtitle: 'Görevli Paneli'
  },
  {
    id: 'U3',
    name: 'Umut Müşteri',
    email: 'umut@kutuphane.com',
    password: 'customer',
    role: 'Müşteri',
    licenseDuration: '12 Aylık',
    licenseStartDate: '2026-01-16',
    licenseEndDate: '2027-01-16',
    panelTitle: 'LIBRA-PRO',
    panelSubtitle: 'Müşteri Portalı'
  },
  {
    id: 'U4',
    name: 'Ahmet SüresiDolmuş',
    email: 'ahmet@kutuphane.com',
    password: 'ahmet',
    role: 'Müşteri',
    licenseDuration: '1 Aylık',
    licenseStartDate: '2026-05-01',
    licenseEndDate: '2026-06-01',
    panelTitle: 'LIBRA-PRO',
    panelSubtitle: 'Müşteri Portalı'
  }
];

export function calculateLicenseEndDate(startDateStr: string, duration: '1 Aylık' | '3 Aylık' | '6 Aylık' | '12 Aylık' | 'Sınırsız'): string {
  if (duration === 'Sınırsız') {
    return '2036-07-16';
  }
  const date = new Date(startDateStr);
  // User requested exact day logic (e.g. 3 months = 90 days)
  const daysMap = {
    '1 Aylık': 30,
    '3 Aylık': 90,
    '6 Aylık': 180,
    '12 Aylık': 365
  };
  const daysToAdd = daysMap[duration] || 30;
  date.setDate(date.getDate() + daysToAdd);
  return date.toISOString().split('T')[0];
}

// Initial Sample Data
const INITIAL_SETTINGS: AppSettings = {
  dailyFineRate: 5.0
};

const INITIAL_BOOKS: Book[] = [
  {
    id: 'B1',
    title: 'Nutuk',
    author: 'Mustafa Kemal Atatürk',
    isbn: '9789751601247',
    category: 'Tarih',
    publisher: 'Türk Tarih Kurumu',
    publishYear: 1927,
    totalStock: 5,
    availableStock: 4,
    shelf: 'A-1',
    addedDate: '2026-01-10'
  },
  {
    id: 'B2',
    title: 'Sineklerin Tanrısı',
    author: 'William Golding',
    isbn: '9789750719387',
    category: 'Roman',
    publisher: 'Can Yayınları',
    publishYear: 1954,
    totalStock: 3,
    availableStock: 2,
    shelf: 'B-3',
    addedDate: '2026-02-15'
  },
  {
    id: 'B3',
    title: 'Clean Code',
    author: 'Robert C. Martin',
    isbn: '9780132350884',
    category: 'Yazılım',
    publisher: 'Prentice Hall',
    publishYear: 2008,
    totalStock: 2,
    availableStock: 1,
    shelf: 'E-1',
    addedDate: '2026-03-01'
  },
  {
    id: 'B4',
    title: 'Kürk Mantolu Madonna',
    author: 'Sabahattin Ali',
    isbn: '9789753631624',
    category: 'Roman',
    publisher: 'Yapı Kredi Yayınları',
    publishYear: 1943,
    totalStock: 8,
    availableStock: 8,
    shelf: 'C-2',
    addedDate: '2026-04-12'
  },
  {
    id: 'B5',
    title: 'Kozmos',
    author: 'Carl Sagan',
    isbn: '9789754054019',
    category: 'Bilim',
    publisher: 'Altın Kitaplar',
    publishYear: 1980,
    totalStock: 4,
    availableStock: 4,
    shelf: 'D-4',
    addedDate: '2026-05-20'
  }
];

const INITIAL_MEMBERS: Member[] = [
  {
    id: 'M1',
    name: 'Umut',
    surname: 'Ramazan',
    tcNo: '12345678901',
    phone: '0555 123 4567',
    email: 'umut@example.com',
    registrationDate: '2026-01-12',
    status: 'Active'
  },
  {
    id: 'M2',
    name: 'Elif',
    surname: 'Yılmaz',
    tcNo: '23456789012',
    phone: '0532 987 6543',
    email: 'elif@example.com',
    registrationDate: '2026-02-18',
    status: 'Active'
  },
  {
    id: 'M3',
    name: 'Can',
    surname: 'Demir',
    tcNo: '34567890123',
    phone: '0544 555 1234',
    email: 'can@example.com',
    registrationDate: '2026-03-05',
    status: 'Active'
  },
  {
    id: 'M4',
    name: 'Ayşe',
    surname: 'Kaya',
    tcNo: '45678901244',
    phone: '0505 444 8899',
    email: 'ayse@example.com',
    registrationDate: '2026-04-20',
    status: 'Active'
  }
];

// Returns dates relative to current date (July 16, 2026) for robust demo
const INITIAL_BORROWS: Borrow[] = [
  {
    id: 'TR1',
    bookId: 'B1',
    bookTitle: 'Nutuk',
    memberId: 'M2',
    memberName: 'Elif Yılmaz',
    borrowDate: '2026-07-02', // 14 days ago
    dueDate: '2026-07-09',    // 7 days ago (Late!)
    returnDate: null,
    status: 'Delayed',
    fine: 35 // 7 days * 5 TL
  },
  {
    id: 'TR2',
    bookId: 'B3',
    bookTitle: 'Clean Code',
    memberId: 'M3',
    memberName: 'Can Demir',
    borrowDate: '2026-07-12', // 4 days ago
    dueDate: '2026-07-26',    // 10 days remaining
    returnDate: null,
    status: 'Active',
    fine: 0
  },
  {
    id: 'TR3',
    bookId: 'B2',
    bookTitle: 'Sineklerin Tanrısı',
    memberId: 'M4',
    memberName: 'Ayşe Kaya',
    borrowDate: '2026-07-01', // 15 days ago
    dueDate: '2026-07-15',    // 1 day ago (Late!)
    returnDate: null,
    status: 'Delayed',
    fine: 5 // 1 day * 5 TL
  },
  {
    id: 'TR4',
    bookId: 'B4',
    bookTitle: 'Kürk Mantolu Madonna',
    memberId: 'M1',
    memberName: 'Umut Ramazan',
    borrowDate: '2026-07-05',
    dueDate: '2026-07-19',
    returnDate: '2026-07-14', // Returned on time
    status: 'Returned',
    fine: 0
  }
];

const INITIAL_LOGS: SystemLog[] = [
  {
    id: 'L1',
    timestamp: '2026-07-16 09:00:15',
    action: 'SİSTEM_BAŞLATMA',
    user: 'Sistem',
    details: 'Kütüphane Otomasyonu başarıyla kuruldu.'
  },
  {
    id: 'L2',
    timestamp: '2026-07-16 09:15:32',
    action: 'ÖDÜNÇ_VERME',
    user: 'Umut Ramazan',
    details: 'Elif Yılmaz isimli üyeye "Nutuk" ödünç verildi.'
  },
  {
    id: 'L3',
    timestamp: '2026-07-16 10:20:44',
    action: 'İADE_ALMA',
    user: 'Umut Ramazan',
    details: 'Umut Ramazan isimli üyeden "Kürk Mantolu Madonna" iade alındı.'
  }
];

// Helper to calculate difference in days
export function getDaysDifference(date1Str: string, date2Str: string): number {
  const d1 = new Date(date1Str);
  const d2 = new Date(date2Str);
  // Reset hours
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  const diffTime = d2.getTime() - d1.getTime();
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

// Recalculates delays and fines based on current system date
export function syncBorrowings(borrows: Borrow[], currentDateStr: string, dailyFineRate: number = 5.0): Borrow[] {
  return borrows.map(b => {
    if (b.returnDate) {
      return { ...b, status: 'Returned' };
    }
    const daysLate = getDaysDifference(b.dueDate, currentDateStr);
    if (daysLate > 0) {
      return {
        ...b,
        status: 'Delayed',
        fine: daysLate * dailyFineRate
      };
    } else {
      return {
        ...b,
        status: 'Active',
        fine: 0
      };
    }
  });
}


// API Endpoints
const API_URL = '/api';

export async function fetchAllData() {
  try {
    const response = await fetch(`${API_URL}/data`);
    if (!response.ok) throw new Error('API request failed');
    return await response.json();
  } catch (err) {
    console.error('Error fetching data from API:', err);
    // Fallback to initial data if API fails
    return {
      books: INITIAL_BOOKS,
      members: INITIAL_MEMBERS,
      borrows: INITIAL_BORROWS,
      logs: INITIAL_LOGS,
      license: {
        key: 'POLIMERSOFT-KUTUPHANE-99',
        type: 'TAM',
        ownerName: 'Polimersoft',
        activationDate: '2026-07-16',
        expiryDate: '2030-07-16'
      },
      users: INITIAL_USERS,
      settings: INITIAL_SETTINGS
    };
  }
}

export async function syncToDB(type: string, data: any) {
  try {
    const response = await fetch(`${API_URL}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, data })
    });
    return await response.json();
  } catch (err) {
    console.error(`Error syncing ${type} to DB:`, err);
    return { success: false };
  }
}

export async function updateUserInDB(id: string, user: User) {
  try {
    const response = await fetch(`${API_URL}/users/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    return await response.json();
  } catch (err) {
    console.error(`Error updating user ${id} in DB:`, err);
    return { success: false };
  }
}

// Local Storage Loaders (Keeping for legacy if needed, but mostly unused now)
export function getStoredData() {
  return {
    books: INITIAL_BOOKS,
    members: INITIAL_MEMBERS,
    borrows: INITIAL_BORROWS,
    logs: INITIAL_LOGS,
    license: {
      key: 'POLIMERSOFT-KUTUPHANE-99',
      type: 'TAM',
      ownerName: 'Polimersoft',
      activationDate: '2026-07-16',
      expiryDate: '2030-07-16'
    },
    users: INITIAL_USERS,
    settings: INITIAL_SETTINGS
  };
}

// Local Storage Savers (Optional: still save to localStorage as a cache)
export function saveToStorage(key: string, data: any) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(data));
  }
}

// Formatters
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(value);
}

export function formatDate(dateStr: string): string {
  try {
    const options: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString('tr-TR', options);
  } catch (e) {
    return dateStr;
  }
}

// Log Generator
export function createLog(action: string, user: string, details: string): SystemLog {
  const now = new Date();
  const timeStr = now.toISOString().replace('T', ' ').substring(0, 19);
  return {
    id: 'L_' + Math.random().toString(36).substring(2, 9),
    timestamp: timeStr,
    action,
    user,
    details
  };
}
