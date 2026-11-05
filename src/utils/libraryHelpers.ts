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

// Initial Sample Data
const INITIAL_SETTINGS: AppSettings = {
  dailyFineRate: 5.0
};

const INITIAL_USERS: User[] = [
  {
    id: 'U1',
    name: 'Sistem Yöneticisi',
    email: 'admin@kutuphane.com',
    password: 'admin',
    role: 'Admin',
    licenseDuration: 'Sınırsız',
    licenseStartDate: new Date().toISOString().split('T')[0],
    licenseEndDate: '2036-07-16',
    panelTitle: 'LIBRA-PRO',
    panelSubtitle: 'Otomasyon Paneli',
    tenantId: 'T1'
  },
  {
    id: 'U2',
    name: 'Canan Görevli',
    email: 'canan@kutuphane.com',
    password: 'staff',
    role: 'Görevli',
    licenseDuration: '1 Aylık',
    licenseStartDate: new Date().toISOString().split('T')[0],
    licenseEndDate: new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0],
    panelTitle: 'LIBRA-PRO',
    panelSubtitle: 'Görevli Paneli',
    tenantId: 'T1'
  },
  {
    id: 'U3',
    name: 'Umut Müşteri',
    email: 'umut@kutuphane.com',
    password: 'customer',
    role: 'Müşteri',
    licenseDuration: '12 Aylık',
    licenseStartDate: new Date().toISOString().split('T')[0],
    licenseEndDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString().split('T')[0],
    panelTitle: 'LIBRA-PRO',
    panelSubtitle: 'Müşteri Portalı',
    tenantId: 'T1'
  }
];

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
  }
];

const INITIAL_BORROWS: Borrow[] = [];

const INITIAL_LOGS: SystemLog[] = [
  {
    id: 'L1',
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    action: 'SİSTEM_BAŞLATMA',
    user: 'Sistem',
    details: 'Kütüphane Otomasyonu başarıyla kuruldu.'
  }
];

// Local Storage Loaders
export function getStoredData() {
  const getJson = (key: string, fallback: any) => {
    if (typeof window === 'undefined') return fallback;
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  };

  return {
    books: getJson('lib_books', INITIAL_BOOKS),
    members: getJson('lib_members', INITIAL_MEMBERS),
    borrows: getJson('lib_borrows', INITIAL_BORROWS),
    logs: getJson('lib_logs', INITIAL_LOGS),
    license: getJson('lib_license', {
      key: 'POLIMERSOFT-KUTUPHANE-99',
      type: 'TAM',
      ownerName: 'Polimersoft',
      activationDate: new Date().toISOString().split('T')[0],
      expiryDate: '2030-07-16'
    }),
    users: getJson('lib_users', INITIAL_USERS),
    settings: getJson('lib_settings', INITIAL_SETTINGS)
  };
}

export function calculateLicenseEndDate(startDateStr: string, duration: string): string {
  if (duration === 'Sınırsız') {
    return '2036-07-16';
  }
  const date = new Date(startDateStr);
  if (isNaN(date.getTime())) return startDateStr;
  
  const daysMap: Record<string, number> = {
    '1 Aylık': 30,
    '3 Aylık': 90,
    '6 Aylık': 180,
    '12 Aylık': 365
  };
  const daysToAdd = daysMap[duration] || 30;
  date.setDate(date.getDate() + daysToAdd);
  return date.toISOString().split('T')[0];
}

export function getDaysDifference(date1Str: string, date2Str: string): number {
  const d1 = new Date(date1Str);
  const d2 = new Date(date2Str);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  const diffTime = d2.getTime() - d1.getTime();
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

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

export async function fetchAllData(tenantId?: string, role?: string, email?: string) {
  try {
    const params = new URLSearchParams();
    if (tenantId) params.append('tenantId', tenantId);
    if (role) params.append('role', role);
    if (email) params.append('email', email);
    const url = `${API_URL}/data?${params.toString()}`;
    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`API responded with status: ${response.status}`);
      throw new Error('API request failed');
    }
    
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      console.warn('API returned non-JSON response, falling back to local storage');
      return getStoredData();
    }

    const data = await response.json();
    
    // Normalize user roles (trim trailing spaces from DB)
    if (data.users && Array.isArray(data.users)) {
      data.users = data.users.map((u: any) => ({
        ...u,
        role: (u.role || '').trim()
      }));
    }

    // Normalize settings dailyFineRate to number
    if (data.settings && data.settings.dailyFineRate !== undefined) {
      data.settings.dailyFineRate = parseFloat(data.settings.dailyFineRate) || 5.0;
    }
    
    return data;
  } catch (err) {
    console.error('Error fetching data from API:', err);
    return getStoredData();
  }
}

export async function login(email: string, password: string): Promise<User | null> {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();
  try {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password: cleanPassword })
    });
    if (response.ok) {
      const user = await response.json();
      return user;
    }
  } catch (err) {
    console.error('Login error:', err);
  }

  // Fallback to initial/stored users if database or network failed
  const fallback = getStoredData();
  const found = fallback.users.find(
    u => u.email.trim().toLowerCase() === cleanEmail && (u.password || '').trim() === cleanPassword
  );
  return found || null;
}

export async function syncToDB(type: string, data: any, tenantId?: string) {
  try {
    const response = await fetch(`${API_URL}/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, data, tenantId })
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

export function saveToStorage(key: string, data: any) {
  if (typeof window !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(data));
  }
}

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
