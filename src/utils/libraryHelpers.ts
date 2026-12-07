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

// ================= API & Oturum =================
const API_URL = '/api';
const TOKEN_KEY = 'lib_token';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* ignore */
  }
}
export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}
function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const t = getToken();
  return { ...(t ? { Authorization: `Bearer ${t}` } : {}), ...(extra || {}) };
}

function normalizeData(data: any) {
  if (data?.users && Array.isArray(data.users)) {
    data.users = data.users.map((u: any) => ({ ...u, role: (u.role || '').trim() }));
  }
  if (data?.settings && data.settings.dailyFineRate !== undefined) {
    data.settings.dailyFineRate = parseFloat(data.settings.dailyFineRate) || 5.0;
  }
  return data;
}

export async function fetchAllData(_tenantId?: string, _role?: string, _email?: string) {
  try {
    const response = await fetch(`${API_URL}/data`, { headers: authHeaders() });
    if (response.status === 401) {
      clearToken();
      return { books: [], members: [], borrows: [], logs: [], users: [], settings: { dailyFineRate: 5.0 }, license: null };
    }
    if (!response.ok) throw new Error('API request failed');
    const data = await response.json();
    return normalizeData(data);
  } catch (err) {
    console.error('Error fetching data from API:', err);
    return { books: [], members: [], borrows: [], logs: [], users: [], settings: { dailyFineRate: 5.0 }, license: null };
  }
}

export type LoginResult = { user?: User; twoFactorRequired?: boolean; error?: string; captcha?: boolean };

export async function fetchCaptcha(): Promise<{ id: string; svg: string } | null> {
  try {
    const res = await fetch(`${API_URL}/captcha`, { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function submitContact(payload: {
  name: string;
  email: string;
  phone?: string;
  message: string;
  captchaId?: string;
  captchaAnswer?: string;
}): Promise<{ ok: boolean; error?: string; captcha?: boolean }> {
  try {
    const res = await fetch(`${API_URL}/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data?.error || 'Mesaj gönderilemedi.', captcha: !!data?.captcha };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı.' };
  }
}

export async function loginRequest(
  email: string,
  password: string,
  code?: string,
  captchaId?: string,
  captchaAnswer?: string
): Promise<LoginResult> {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();
  try {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        password: cleanPassword,
        code: code || '',
        captchaId: captchaId || '',
        captchaAnswer: captchaAnswer || '',
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.ok) {
      if (data.twoFactorRequired) return { twoFactorRequired: true };
      if (data.token) setToken(data.token);
      return { user: data.user as User };
    }
    return { error: data?.error || 'Giriş başarısız', captcha: !!data?.captcha };
  } catch (err) {
    console.error('Login error:', err);
    return { error: 'Sunucuya ulaşılamadı' };
  }
}

export async function login(email: string, password: string): Promise<User | null> {
  const res = await loginRequest(email, password);
  return res.user || null;
}

// ================= Güvenlik (2FA / parola) =================
export async function get2FAStatus(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/2fa/status`, { headers: authHeaders() });
    if (!res.ok) return false;
    const d = await res.json();
    return !!d.enabled;
  } catch {
    return false;
  }
}
export async function setup2FA(): Promise<{ secret: string; otpauth: string } | null> {
  try {
    const res = await fetch(`${API_URL}/2fa/setup`, { method: 'POST', headers: authHeaders() });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
export async function enable2FA(secret: string, code: string) {
  return saJson(`${API_URL}/2fa/enable`, { method: 'POST', body: JSON.stringify({ secret, code }) });
}
export async function disable2FA(code: string) {
  return saJson(`${API_URL}/2fa/disable`, { method: 'POST', body: JSON.stringify({ code }) });
}
export async function changePassword(currentPassword: string, newPassword: string) {
  return saJson(`${API_URL}/change-password`, {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function registerInstitution(payload: {
  institutionName: string;
  name: string;
  email: string;
  phone?: string;
  password: string;
  captchaId?: string;
  captchaAnswer?: string;
}): Promise<{ user: User; license: any } | { error: string }> {
  try {
    const response = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) return { error: data?.error || 'Kayıt başarısız' };
    if (data?.token) setToken(data.token);
    return { user: data.user as User, license: data.license };
  } catch (err) {
    return { error: 'Sunucuya ulaşılamadı' };
  }
}

export async function getMe(): Promise<{ user: User; license: any; institution: any; superAdminPath?: string } | null> {
  const t = getToken();
  if (!t) return null;
  try {
    const response = await fetch(`${API_URL}/me`, { headers: authHeaders() });
    if (!response.ok) {
      if (response.status === 401) clearToken();
      return null;
    }
    return await response.json();
  } catch {
    return null;
  }
}

export async function getLicenseStatus(): Promise<any | null> {
  try {
    const response = await fetch(`${API_URL}/license`, { headers: authHeaders() });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  }
}

export async function logout() {
  try {
    await fetch(`${API_URL}/logout`, { method: 'POST', headers: authHeaders() });
  } catch {
    /* ignore */
  }
  clearToken();
}

export async function syncToDB(type: string, data: any, _tenantId?: string) {
  try {
    const response = await fetch(`${API_URL}/sync`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ type, data }),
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
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(user),
    });
    return await response.json();
  } catch (err) {
    console.error(`Error updating user ${id} in DB:`, err);
    return { success: false };
  }
}

export async function updateProfile(payload: {
  name: string;
  email: string;
  currentPassword?: string;
  newPassword?: string;
}): Promise<{ ok?: boolean; user?: User; error?: string }> {
  return saJson(`${API_URL}/profile`, { method: 'PUT', body: JSON.stringify(payload) }).then((r) => ({
    ...r.data,
    ok: r.ok,
    error: r.ok ? undefined : r.data?.error,
  }));
}

// ================= Süper Admin API =================
async function saJson(url: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: authHeaders({ 'Content-Type': 'application/json' }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function saGetInstitutions() {
  return saJson(`${API_URL}/super-admin/institutions`);
}
export async function saGetInstitutionUsers(institutionId: number) {
  return saJson(`${API_URL}/super-admin/institutions/${institutionId}/users`);
}
export async function saUpdateUser(id: string, body: any) {
  return saJson(`${API_URL}/users/${id}`, { method: 'PUT', body: JSON.stringify(body) });
}
export async function saDeleteUser(id: string) {
  return saJson(`${API_URL}/users/${id}`, { method: 'DELETE' });
}
export async function saExtend(body: any) {
  return saJson(`${API_URL}/super-admin/extend`, { method: 'POST', body: JSON.stringify(body) });
}
export async function saCreateInstitution(body: any) {
  return saJson(`${API_URL}/super-admin/institution`, { method: 'POST', body: JSON.stringify(body) });
}
export async function saToggle(body: any) {
  return saJson(`${API_URL}/super-admin/toggle`, { method: 'POST', body: JSON.stringify(body) });
}
export async function saResetPassword(body: any) {
  return saJson(`${API_URL}/super-admin/reset-password`, { method: 'POST', body: JSON.stringify(body) });
}
export function fullBackupUrl(): string {
  return `${API_URL}/super-admin/full-backup`;
}
export async function saRestore(body: any) {
  return saJson(`${API_URL}/super-admin/restore`, { method: 'POST', body: JSON.stringify(body) });
}
export async function saGetSiteSettings() {
  return saJson(`${API_URL}/super-admin/site-settings`);
}
export async function saSaveSiteSettings(body: any) {
  return saJson(`${API_URL}/super-admin/site-settings`, { method: 'POST', body: JSON.stringify(body) });
}

// Gizli süper admin yolu
export async function checkAdminRoute(path: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/public/admin-route?p=${encodeURIComponent(path)}`, { cache: 'no-store' });
    if (!res.ok) return false;
    const d = await res.json().catch(() => ({}));
    return !!d.ok;
  } catch {
    return false;
  }
}
export async function saGetPath(): Promise<{ ok: boolean; path?: string }> {
  const r = await saJson(`${API_URL}/super-admin/path`);
  return { ok: r.ok, path: r.data?.path };
}
export async function saSetPath(path: string) {
  return saJson(`${API_URL}/super-admin/path`, { method: 'POST', body: JSON.stringify({ path }) });
}

// Lisans yenileme talepleri
export type LicenseRequestRow = {
  id: number;
  institution_id?: number;
  user_name?: string;
  user_email?: string;
  package?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at?: string;
  resolved_at?: string;
  institution_name?: string;
  institution_code?: string;
};
export async function submitLicenseRequest(body: { package: string; note?: string }) {
  return saJson(`${API_URL}/license-request`, { method: 'POST', body: JSON.stringify(body) });
}
export async function getMyLicenseRequests(): Promise<{ ok: boolean; requests: LicenseRequestRow[] }> {
  const r = await saJson(`${API_URL}/license-requests`);
  return { ok: r.ok, requests: (r.data?.requests || []) as LicenseRequestRow[] };
}
export async function saGetLicenseRequests(): Promise<{ ok: boolean; requests: LicenseRequestRow[] }> {
  const r = await saJson(`${API_URL}/super-admin/license-requests`);
  return { ok: r.ok, requests: (r.data?.requests || []) as LicenseRequestRow[] };
}
export async function saResolveLicenseRequest(id: number, body: { action: 'approve' | 'reject'; package?: string }) {
  return saJson(`${API_URL}/super-admin/license-requests/${id}/resolve`, { method: 'POST', body: JSON.stringify(body) });
}

// Herkese açık site bilgisi (WhatsApp + hakkımızda/iletişim)
export type SiteContent = {
  aboutTitle: string;
  aboutText: string;
  contactTitle: string;
  contactText: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
};
export type PublicSite = {
  whatsapp: { number: string; message: string; enabled: boolean };
  content?: SiteContent;
};
export async function getPublicSite(): Promise<PublicSite | null> {
  try {
    const res = await fetch(`${API_URL}/public/site`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}
export function whatsappHref(cfg: { number: string; message: string }, context?: string): string {
  const text = context ? `${cfg.message}\n\n${context}` : cfg.message;
  return `https://wa.me/${cfg.number}?text=${encodeURIComponent(text)}`;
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
