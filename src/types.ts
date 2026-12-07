/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string; // Used for barcode scanning as well
  category: string;
  publisher: string;
  publishYear: number;
  totalStock: number;
  availableStock: number;
  shelf: string; // Coordinate like "Raf A-1", "Raf C-4"
  addedDate: string;
}

export interface Member {
  id: string;
  name: string;
  surname: string;
  tcNo: string;
  phone: string;
  email: string;
  registrationDate: string;
  status: 'Active' | 'Suspended';
  photo?: string;
}

export interface Borrow {
  id: string;
  bookId: string;
  bookTitle: string; // Cached for quick UI display
  memberId: string;
  memberName: string; // Cached for quick UI display
  borrowDate: string;
  dueDate: string;
  returnDate: string | null; // null if still borrowed
  status: 'Active' | 'Returned' | 'Delayed';
  fine: number; // Accrued fine in TL
}

export interface LicenseInfo {
  key: string;
  type: 'Demo' | 'Standard' | 'Pro' | 'TAM';
  status: 'Active' | 'Expired' | 'Inactive';
  activationDate: string;
  expirationDate: string;
  ownerName: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  action: string; // e.g. "KİTAP_EKLEME", "ÜYE_KAYIT", "ÖDÜNÇ_VERME", "İADE_ALMA", "YEDEK_YÜKLEME"
  user: string;
  details: string;
}

export interface SystemStats {
  totalBooks: number;
  borrowedBooks: number;
  availableBooks: number;
  delayedBooks: number;
  totalMembers: number;
  totalFines: number;
}

export interface AppSettings {
  dailyFineRate: number;
  photo?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'Admin' | 'Görevli' | 'Müşteri' | 'super_admin';
  licenseDuration: string;
  licenseStartDate: string;
  licenseEndDate: string;
  panelTitle?: string;
  panelSubtitle?: string;
  photo?: string;
  tenantId: string;
  institution_id?: number;
  active?: number;
}

export type PackageKey = 'trial' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual';

export interface Institution {
  id: number;
  name: string;
  code: string;
  email: string;
  phone?: string | null;
  active: number;
  created_at?: string;
}

export interface LicenseStatus {
  license: {
    id: number;
    institution_id: number;
    package: PackageKey | string;
    start_date: string;
    end_date: string;
    max_books: number | null;
    max_members: number | null;
  } | null;
  daysLeft: number;
  expired: boolean;
  level: 'ok' | 'warning' | 'expired' | 'none';
  counts?: { books: number; members: number };
  packageName?: string | null;
}

