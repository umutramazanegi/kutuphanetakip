import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import nodemailer from 'nodemailer';
import { PLANS, PLAN_ORDER, getPlan, planHasFeature, isPlanKey, type PlanKey, type FeatureKey } from './src/shared/plans';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
const port = Number(process.env.PORT || 3000);
const CONTACT_EMAIL = 'info@polimersoft.com';

// ================= Paketler (tek kaynak: src/shared/plans.ts) =================
type PackageKey = PlanKey;
const PACKAGES: Record<PackageKey, { name: string; days: number; maxBooks: number | null; maxMembers: number | null; maxStaff: number | null; features: FeatureKey[] }> =
  Object.fromEntries(
    PLAN_ORDER.map((k) => [k, {
      name: PLANS[k].name,
      days: PLANS[k].days,
      maxBooks: PLANS[k].maxBooks,
      maxMembers: PLANS[k].maxMembers,
      maxStaff: PLANS[k].maxStaff,
      features: PLANS[k].features,
    }])
  ) as any;

// ================= Güvenlik / CORS / başlıklar =================
const ALLOWED_ORIGINS = new Set([
  'https://kitap.polimersoft.com',
  'http://kitap.polimersoft.com',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || ALLOWED_ORIGINS.has(origin)) return cb(null, true);
      return cb(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'OPTIONS'],
  })
);

app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "base-uri 'self'",
      "frame-ancestors 'self'",
      "object-src 'none'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data: https://fonts.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "script-src 'self' 'unsafe-inline' blob:",
      "connect-src 'self'",
      "worker-src 'self' blob:",
    ].join('; ')
  );
  next();
});

app.use(express.json({ limit: '25mb' }));

app.use((req, _res, next) => {
  if (!req.url.startsWith('/api/health')) {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  }
  next();
});

// Gizli dosya koruması
app.use((req, res, next) => {
  const u = req.path.toLowerCase();
  if (
    u.startsWith('/.env') ||
    u.startsWith('/.git') ||
    u === '/package.json' ||
    u === '/server.ts' ||
    u.startsWith('/node_modules')
  ) {
    return res.status(404).send('Not found');
  }
  next();
});

// ================= Login rate limit =================
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX = 10;
const loginHits = new Map<string, { count: number; resetAt: number }>();
function clientIp(req: express.Request): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.length > 0) return xff.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}
function loginLimited(ip: string): boolean {
  const b = loginHits.get(ip);
  if (!b || Date.now() > b.resetAt) return false;
  return b.count >= LOGIN_MAX;
}
function loginFail(ip: string): void {
  const now = Date.now();
  const b = loginHits.get(ip);
  if (!b || now > b.resetAt) loginHits.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  else b.count += 1;
}

// ================= Veritabanı =================
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'kutuphane.db');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('busy_timeout = 5000');

function today(): string {
  return new Date().toISOString().split('T')[0];
}
function addDays(baseISO: string, days: number): string {
  const d = new Date(baseISO + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}
function daysBetween(fromISO: string, toISO: string): number {
  const a = new Date(fromISO + 'T00:00:00');
  const b = new Date(toISO + 'T00:00:00');
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

db.exec(`
  CREATE TABLE IF NOT EXISTS Institutions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL,
    phone TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS Licenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    institution_id INTEGER NOT NULL,
    package TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    max_books INTEGER,
    max_members INTEGER,
    note TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS Sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS Users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT,
    password TEXT,
    password_hash TEXT,
    role TEXT,
    licenseDuration TEXT,
    licenseStartDate TEXT,
    licenseEndDate TEXT,
    panelTitle TEXT,
    panelSubtitle TEXT,
    photo TEXT,
    profilePic TEXT,
    themeColor TEXT,
    tenantId TEXT,
    institution_id INTEGER,
    active INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS Books (
    id TEXT PRIMARY KEY, title TEXT, author TEXT, isbn TEXT, category TEXT,
    publisher TEXT, publishYear INTEGER, totalStock INTEGER, availableStock INTEGER,
    shelf TEXT, addedDate TEXT, barcode TEXT, tenantId TEXT, institution_id INTEGER
  );
  CREATE TABLE IF NOT EXISTS Members (
    id TEXT PRIMARY KEY, name TEXT, surname TEXT, tcNo TEXT, phone TEXT, email TEXT,
    registrationDate TEXT, status TEXT, tenantId TEXT, institution_id INTEGER
  );
  CREATE TABLE IF NOT EXISTS Borrows (
    id TEXT PRIMARY KEY, bookId TEXT, bookTitle TEXT, memberId TEXT, memberName TEXT,
    borrowDate TEXT, dueDate TEXT, returnDate TEXT, status TEXT, fine REAL,
    tenantId TEXT, institution_id INTEGER
  );
  CREATE TABLE IF NOT EXISTS Logs (
    id TEXT PRIMARY KEY, timestamp TEXT, action TEXT, "user" TEXT, details TEXT,
    tenantId TEXT, institution_id INTEGER
  );
  CREATE TABLE IF NOT EXISTS Settings (
    tenantId TEXT NOT NULL, "key" TEXT NOT NULL, value TEXT, PRIMARY KEY (tenantId, "key")
  );
  CREATE TABLE IF NOT EXISTS Backups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    institution_id INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    size INTEGER,
    label TEXT
  );
  CREATE TABLE IF NOT EXISTS site_settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );
  CREATE TABLE IF NOT EXISTS LicenseRequests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    institution_id INTEGER NOT NULL,
    user_id TEXT,
    user_name TEXT,
    user_email TEXT,
    package TEXT,
    note TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    resolved_at TEXT,
    resolved_by TEXT
  );
`);

// Sütun eklemeleri (eski şemadan geçiş)
function ensureColumn(table: string, col: string, def: string) {
  try {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === col)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
    }
  } catch {
    /* tablo yoksa yoksay */
  }
}
ensureColumn('Users', 'password_hash', 'TEXT');
ensureColumn('Users', 'institution_id', 'INTEGER');
ensureColumn('Users', 'active', 'INTEGER DEFAULT 1');
ensureColumn('Users', 'totp_secret', 'TEXT');
ensureColumn('Users', 'totp_enabled', 'INTEGER DEFAULT 0');
ensureColumn('Users', 'last_login_at', 'TEXT');
for (const t of ['Books', 'Members', 'Borrows', 'Logs']) {
  ensureColumn(t, 'institution_id', 'INTEGER');
}

// ---- Parola politikası: en az 8 karakter, harf + rakam ----
function validatePassword(pw: string): string | null {
  if (!pw || pw.length < 8) return 'Şifre en az 8 karakter olmalıdır.';
  if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(pw) || !/[0-9]/.test(pw)) {
    return 'Şifre en az bir harf ve bir rakam içermelidir.';
  }
  return null;
}

// ---- TOTP (RFC 6238) - ek bağımlılık yok ----
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(buf: Buffer): string {
  let bits = 0, value = 0, out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(str: string): Buffer {
  const clean = str.replace(/=+$/g, '').toUpperCase();
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const c of clean) {
    const idx = B32.indexOf(c);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}
function totpAt(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    1000000;
  return String(code).padStart(6, '0');
}
function verifyTotp(secret: string, token: string): boolean {
  if (!secret || !token) return false;
  const code = String(token).replace(/\D/g, '');
  if (code.length !== 6) return false;
  const counter = Math.floor(Date.now() / 1000 / 30);
  for (let w = -1; w <= 1; w++) {
    if (totpAt(secret, counter + w) === code) return true;
  }
  return false;
}
function newTotpSecret(): string {
  return base32Encode(crypto.randomBytes(20));
}

// ---- Site (global) ayarları: WhatsApp yönlendirmesi ----
function getSiteSetting(key: string): string {
  const r = db.prepare('SELECT value FROM site_settings WHERE key = ?').get(key) as any;
  return r?.value ?? '';
}
function setSiteSetting(key: string, value: string) {
  db.prepare(
    'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, value);
}
function whatsappConfig() {
  const number = getSiteSetting('whatsapp_number').replace(/\D/g, '');
  const message =
    getSiteSetting('whatsapp_message') ||
    'Merhaba, Polimersoft Kütüphane Otomasyonu hakkında bilgi almak istiyorum.';
  const enabled = getSiteSetting('whatsapp_enabled') !== '0' && number.length >= 10;
  return { number, message, enabled };
}

// ---- Site içeriği: Hakkımızda / İletişim (süper admin düzenler) ----
function siteContent() {
  return {
    aboutTitle: getSiteSetting('about_title') || 'Hakkımızda',
    aboutText:
      getSiteSetting('about_text') ||
      'Polimersoft Kütüphane, kurumların kitap, üye ve ödünç süreçlerini tek panelden yönettiği bulut tabanlı bir otomasyon sistemidir. Barkodlu ödünç-iade, raf etiketleri, raporlama ve otomatik yedekleme ile kütüphanenizi dakikalar içinde dijitalleştirin.',
    contactTitle: getSiteSetting('contact_title') || 'İletişim',
    contactText:
      getSiteSetting('contact_text') ||
      'Bilgi almak, demo talep etmek veya sorularınızı iletmek için bize ulaşın.',
    contactEmail: getSiteSetting('contact_email') || CONTACT_EMAIL,
    contactPhone: getSiteSetting('contact_phone') || '',
    contactAddress: getSiteSetting('contact_address') || '',
  };
}

// ================= Bot koruması: CAPTCHA + hız sınırı =================
interface CaptchaEntry {
  answer: string;
  expiresAt: number;
}
const captchaStore = new Map<string, CaptchaEntry>();
const CAPTCHA_TTL_MS = 5 * 60 * 1000;
const CAPTCHA_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomInt(min: number, max: number): number {
  return min + crypto.randomInt(0, max - min + 1);
}
function makeCaptchaSvg(code: string): string {
  const w = 220;
  const h = 64;
  const lines: string[] = [];
  for (let i = 0; i < 6; i++) {
    lines.push(
      `<path d="M${randomInt(0, w)} ${randomInt(0, h)} L${randomInt(0, w)} ${randomInt(0, h)}" stroke="#64748b" stroke-width="1" opacity="0.25"/>`
    );
  }
  const glyphs = code
    .split('')
    .map((ch, i) => {
      const x = 22 + i * 38;
      const y = 44 + randomInt(-5, 5);
      const rot = randomInt(-18, 18);
      const color = i % 2 === 0 ? '#e2e8f0' : '#93c5fd';
      return `<text x="${x}" y="${y}" font-family="'Courier New', monospace" font-size="34" font-weight="700" fill="${color}" transform="rotate(${rot} ${x} ${y})">${ch}</text>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Guvenlik kodu"><rect width="${w}" height="${h}" fill="#0f172a" rx="10"/>${lines.join('')}${glyphs}</svg>`;
}
function createCaptcha(): { id: string; svg: string } {
  let code = '';
  const bytes = crypto.randomBytes(5);
  for (let i = 0; i < 5; i++) code += CAPTCHA_ALPHABET[bytes[i] % CAPTCHA_ALPHABET.length];
  const id = crypto.randomBytes(16).toString('hex');
  captchaStore.set(id, { answer: code, expiresAt: Date.now() + CAPTCHA_TTL_MS });
  return { id, svg: makeCaptchaSvg(code) };
}
function verifyCaptcha(id: unknown, answer: unknown): boolean {
  const cid = typeof id === 'string' ? id : '';
  const ans = typeof answer === 'string' ? answer.trim().toUpperCase() : '';
  if (!cid || !ans) return false;
  const entry = captchaStore.get(cid);
  if (!entry) return false;
  captchaStore.delete(cid);
  if (entry.expiresAt < Date.now()) return false;
  return entry.answer === ans;
}

// Genel amaçlı kayan pencere hız sınırlayıcı (true = izin verildi)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateHit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || now > b.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count += 1;
  return b.count <= max;
}

// ================= Gizli süper admin yolu =================
const SUPER_PATH_RE = /^[a-z0-9][a-z0-9-]{4,40}$/;
const RESERVED_PATHS = new Set(['giris', 'kayit', 'kvkk', 'api', 'super-admin', 'admin', 'uploads', '']);
function ensureSuperAdminPath(): string {
  const cur = getSiteSetting('super_admin_path');
  if (cur && SUPER_PATH_RE.test(cur)) return cur;
  const slug = 'yonetim-' + crypto.randomBytes(8).toString('hex');
  setSiteSetting('super_admin_path', slug);
  console.log(`\n===== SÜPER ADMIN PANEL YOLU =====\n  /${slug}\n  (panelden değiştirilebilir)\n=================================\n`);
  return slug;
}
function getSuperAdminPath(): string {
  return getSiteSetting('super_admin_path') || ensureSuperAdminPath();
}

function generateCode(name: string): string {
  const base = (name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'KUT') + '-';
  for (let i = 0; i < 50; i++) {
    const code = base + String(Math.floor(1000 + Math.random() * 9000));
    if (!db.prepare('SELECT id FROM Institutions WHERE code = ?').get(code)) return code;
  }
  return base + Date.now().toString().slice(-6);
}

function seedDefault() {
  let inst = db.prepare('SELECT * FROM Institutions ORDER BY id LIMIT 1').get() as any;
  if (!inst) {
    const info = db
      .prepare('INSERT INTO Institutions (name, code, email, active) VALUES (?,?,?,1)')
      .run('Polimersoft', 'PO-0001', 'admin@kutuphane.com');
    const instId = Number(info.lastInsertRowid);
    const p = PACKAGES.annual;
    db.prepare(
      'INSERT INTO Licenses (institution_id, package, start_date, end_date, max_books, max_members) VALUES (?,?,?,?,?,?)'
    ).run(instId, 'annual', today(), addDays(today(), p.days), p.maxBooks, p.maxMembers);
    inst = db.prepare('SELECT * FROM Institutions WHERE id = ?').get(instId);
  }
  const instId = inst.id;

  // Varsayılan kullanıcılar (şifreler hashlenir)
  const seedUsers = [
    { id: 'U1', name: 'Sistem Yöneticisi', email: 'admin@kutuphane.com', pw: 'admin', role: 'super_admin', lt: 'Sınırsız' },
    { id: 'U2', name: 'Canan Görevli', email: 'canan@kutuphane.com', pw: 'staff', role: 'Görevli', lt: '1 Aylık' },
    { id: 'U3', name: 'Umut Müşteri', email: 'umut@kutuphane.com', pw: 'customer', role: 'Müşteri', lt: '12 Aylık' },
  ];
  for (const u of seedUsers) {
    const exists = db.prepare('SELECT id FROM Users WHERE id = ? OR LOWER(email) = LOWER(?)').get(u.id, u.email);
    if (!exists) {
      db.prepare(
        `INSERT INTO Users (id,name,email,password,password_hash,role,licenseDuration,licenseStartDate,licenseEndDate,panelTitle,panelSubtitle,tenantId,institution_id,active)
         VALUES (?,?,?,NULL,?,?,?,?,?,?,?,?,?,1)`
      ).run(
        u.id, u.name, u.email, bcrypt.hashSync(u.pw, 10), u.role, u.lt,
        today(), addDays(today(), 365), 'LIBRA-PRO', 'Otomasyon Paneli', String(instId), instId
      );
    }
  }

  const seedBooks = [
    { id: 'B1', title: 'Nutuk', author: 'Mustafa Kemal Atatürk', isbn: '9789751601247', category: 'Tarih', publisher: 'Türk Tarih Kurumu', publishYear: 1927, totalStock: 5, availableStock: 4, shelf: 'A-1', addedDate: '2026-01-10' },
    { id: 'B2', title: 'Sineklerin Tanrısı', author: 'William Golding', isbn: '9789750719387', category: 'Roman', publisher: 'Can Yayınları', publishYear: 1954, totalStock: 3, availableStock: 2, shelf: 'B-3', addedDate: '2026-02-15' },
  ];
  for (const b of seedBooks) {
    if (!db.prepare('SELECT id FROM Books WHERE id = ?').get(b.id)) {
      db.prepare(
        `INSERT INTO Books (id,title,author,isbn,category,publisher,publishYear,totalStock,availableStock,shelf,addedDate,tenantId,institution_id)
         VALUES (@id,@title,@author,@isbn,@category,@publisher,@publishYear,@totalStock,@availableStock,@shelf,@addedDate,@tenantId,@institution_id)`
      ).run({ ...b, tenantId: String(instId), institution_id: instId });
    }
  }

  if (!db.prepare('SELECT 1 FROM Settings WHERE tenantId = ?').get(String(instId))) {
    db.prepare('INSERT INTO Settings (tenantId, "key", value) VALUES (?,?,?)').run(String(instId), 'dailyFineRate', '5.0');
  }

  // Eski düz metin şifreleri hashle
  const needHash = db.prepare(
    "SELECT id, password FROM Users WHERE (password_hash IS NULL OR password_hash = '') AND password IS NOT NULL AND password != ''"
  ).all() as { id: string; password: string }[];
  for (const u of needHash) {
    db.prepare('UPDATE Users SET password_hash = ?, password = NULL WHERE id = ?').run(bcrypt.hashSync(u.password, 10), u.id);
  }

  // Eski kayıtlara institution_id doldur
  for (const t of ['Books', 'Members', 'Borrows', 'Logs']) {
    try {
      db.prepare(`UPDATE ${t} SET institution_id = ? WHERE institution_id IS NULL`).run(instId);
      db.prepare(`UPDATE ${t} SET tenantId = ? WHERE tenantId IS NULL`).run(String(instId));
    } catch { /* ignore */ }
  }
  db.prepare('UPDATE Users SET institution_id = ? WHERE institution_id IS NULL').run(instId);
  db.prepare('UPDATE Users SET tenantId = ? WHERE tenantId IS NULL').run(String(instId));

  // Eski 'T1' tenant verilerini yeni kurum id'sine normalize et
  try { db.prepare("UPDATE Settings SET tenantId = ? WHERE tenantId = 'T1'").run(String(instId)); } catch { /* ignore */ }
  for (const t of ['Books', 'Members', 'Borrows', 'Logs']) {
    try { db.prepare(`UPDATE ${t} SET tenantId = ? WHERE tenantId = 'T1'`).run(String(instId)); } catch { /* ignore */ }
  }
  try { db.prepare("UPDATE Users SET tenantId = ? WHERE tenantId = 'T1'").run(String(instId)); } catch { /* ignore */ }

  // SaaS işletmecisi: admin@kutuphane.com her zaman süper yönetici
  db.prepare("UPDATE Users SET role = 'super_admin' WHERE LOWER(TRIM(email)) = 'admin@kutuphane.com'").run();
  db.prepare("UPDATE Users SET institution_id = ? WHERE LOWER(TRIM(email)) = 'admin@kutuphane.com' AND (institution_id IS NULL OR institution_id = 0)").run(instId);
}
seedDefault();
ensureSuperAdminPath();
console.log(`✅ SQLite hazır: ${DB_PATH}`);

// Süresi dolmuş oturum / captcha / hız sınırı kayıtlarını temizle
setInterval(() => {
  try {
    db.prepare("DELETE FROM Sessions WHERE expires_at <= datetime('now')").run();
  } catch { /* ignore */ }
  const now = Date.now();
  for (const [id, e] of captchaStore) if (e.expiresAt < now) captchaStore.delete(id);
  for (const [k, b] of rateBuckets) if (b.resetAt < now) rateBuckets.delete(k);
}, 10 * 60 * 1000).unref?.();

// ================= Yardımcılar =================
// Genel bitiş: en geç biten lisans (toplam erişimin ne zaman sona ereceğini belirler)
function getLicense(institutionId: number) {
  return db
    .prepare('SELECT * FROM Licenses WHERE institution_id = ? ORDER BY end_date DESC, id DESC LIMIT 1')
    .get(institutionId) as any | undefined;
}
// Aktif dönem: bugünü kapsayan lisans dönemi (limitler bu dönemden okunur)
// Örn. 30 günlük paket sürerken 3 aylık alınırsa, eski 30 günün kalan kısmında eski
// paketin limitleri, yeni dönemde 3 aylık paketin limitleri geçerli olur.
function getActiveLicense(institutionId: number, onDate = today()) {
  return db
    .prepare(
      'SELECT * FROM Licenses WHERE institution_id = ? AND start_date <= ? AND end_date >= ? ORDER BY start_date DESC, id DESC LIMIT 1'
    )
    .get(institutionId, onDate, onDate) as any | undefined;
}
// Limitleri belirlemek için: önce bugünü kapsayan dönem, yoksa en geç biten lisans
function effectiveLicense(institutionId: number) {
  return getActiveLicense(institutionId) || getLicense(institutionId);
}
function staffCount(institutionId: number): number {
  const row = db
    .prepare("SELECT COUNT(*) c FROM Users WHERE institution_id = ? AND active = 1 AND role != 'Müşteri' AND role != 'super_admin'")
    .get(institutionId) as any;
  return row.c as number;
}
function planOf(institutionId: number): PlanKey {
  const lic = effectiveLicense(institutionId);
  return isPlanKey(lic?.package) ? (lic!.package as PlanKey) : 'trial';
}
function planFeaturesOf(institutionId: number): FeatureKey[] {
  return getPlan(planOf(institutionId)).features;
}
function licenseStatus(institutionId: number) {
  const lic = getLicense(institutionId);
  if (!lic) {
    const plan = getPlan('trial');
    return {
      license: null,
      active: null,
      daysLeft: 0,
      expired: true,
      level: 'none' as const,
      maxBooks: plan.maxBooks,
      maxMembers: plan.maxMembers,
      maxStaff: plan.maxStaff,
      plan: 'trial' as PlanKey,
      planName: plan.name,
      features: plan.features,
    };
  }
  const active = getActiveLicense(institutionId) || lic;
  const daysLeft = daysBetween(today(), lic.end_date);
  const expired = daysLeft < 0;
  const level = expired ? ('expired' as const) : daysLeft <= 5 ? ('warning' as const) : ('ok' as const);
  const plan = getPlan(active?.package);
  return {
    license: lic,
    active,
    daysLeft,
    expired,
    level,
    maxBooks: plan.maxBooks,
    maxMembers: plan.maxMembers,
    maxStaff: plan.maxStaff,
    plan: plan.key,
    planName: plan.name,
    features: plan.features,
  };
}
function institutionCounts(institutionId: number) {
  const books = (db.prepare('SELECT COUNT(*) c FROM Books WHERE institution_id = ?').get(institutionId) as any).c;
  const members = (db.prepare('SELECT COUNT(*) c FROM Members WHERE institution_id = ?').get(institutionId) as any).c;
  const staff = staffCount(institutionId);
  return { books, members, staff };
}
function compatLicense(institutionId: number) {
  const st = licenseStatus(institutionId);
  const lic = st.license;
  if (!lic) return null;
  return {
    key: `LIC-${institutionId}-${lic.id}`,
    type: lic.package,
    status: st.expired ? 'Expired' : 'Active',
    activationDate: lic.start_date,
    expirationDate: lic.end_date,
    ownerName: '',
    daysLeft: st.daysLeft,
    level: st.level,
  };
}
function toUserDTO(row: any) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    password: '',
    role: (row.role || '').trim(),
    licenseDuration: row.licenseDuration,
    licenseStartDate: row.licenseStartDate,
    licenseEndDate: row.licenseEndDate,
    panelTitle: row.panelTitle,
    panelSubtitle: row.panelSubtitle,
    photo: row.photo || row.profilePic || null,
    themeColor: row.themeColor || null,
    tenantId: String(row.institution_id ?? row.tenantId ?? ''),
    institution_id: row.institution_id ?? null,
    active: row.active ?? 1,
    last_login_at: row.last_login_at ?? null,
  };
}

// Oturum
function createSession(userId: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 7 * 86400000).toISOString();
  db.prepare('INSERT INTO Sessions (token, user_id, expires_at) VALUES (?,?,?)').run(token, userId, expires);
  return token;
}
function getSessionUser(req: express.Request): any | null {
  const auth = req.headers['authorization'];
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const s = db
    .prepare("SELECT s.user_id FROM Sessions s WHERE s.token = ? AND s.expires_at > datetime('now')")
    .get(token) as any;
  if (!s) return null;
  return db.prepare('SELECT * FROM Users WHERE id = ? AND active = 1').get(s.user_id) as any;
}
function requireAuth(req: express.Request, res: express.Response): any | null {
  const user = getSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Oturum geçersiz' });
    return null;
  }
  return user;
}
function requireSuper(req: express.Request, res: express.Response): any | null {
  const user = requireAuth(req, res);
  if (!user) return null;
  if ((user.role || '').trim() !== 'super_admin') {
    res.status(403).json({ error: 'Yetkisiz' });
    return null;
  }
  return user;
}

// ================= API: Auth =================
app.post('/api/login', (req, res) => {
  const ip = clientIp(req);
  if (loginLimited(ip)) return res.status(429).json({ error: 'Çok fazla deneme, lütfen sonra tekrar deneyin.' });
  if (!rateHit('login:' + ip, 40, 15 * 60 * 1000)) {
    return res.status(429).json({ error: 'Çok fazla istek. Lütfen biraz sonra tekrar deneyin.' });
  }
  if (!verifyCaptcha(req.body?.captchaId, req.body?.captchaAnswer)) {
    return res.status(400).json({ error: 'Güvenlik kodu hatalı veya süresi doldu.', captcha: true });
  }
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const code = String(req.body?.code || '').trim();
  const row = db.prepare('SELECT * FROM Users WHERE LOWER(TRIM(email)) = ? AND active = 1').get(email) as any;
  if (!row || !row.password_hash || !bcrypt.compareSync(password, row.password_hash)) {
    loginFail(ip);
    return res.status(401).json({ error: 'Geçersiz e-posta veya şifre' });
  }
  // Kurum askıda mı?
  const inst = db.prepare('SELECT * FROM Institutions WHERE id = ?').get(row.institution_id) as any;
  if (!inst || !inst.active) return res.status(403).json({ error: 'Kurum hesabı askıya alınmış' });

  // İki adımlı doğrulama
  if (row.totp_enabled && row.totp_secret) {
    if (!code) {
      return res.status(200).json({ twoFactorRequired: true });
    }
    if (!verifyTotp(row.totp_secret, code)) {
      loginFail(ip);
      return res.status(401).json({ error: 'İki adımlı doğrulama kodu geçersiz' });
    }
  }

  const token = createSession(row.id);
  db.prepare("UPDATE Users SET last_login_at = datetime('now') WHERE id = ?").run(row.id);
  const user = toUserDTO(row);
  const st = licenseStatus(row.institution_id);
  user.licenseEndDate = st.license?.end_date || user.licenseEndDate;
  res.json({ token, user, license: st, twoFactorEnabled: !!row.totp_enabled });
});

app.post('/api/register', (req, res) => {
  const ip = clientIp(req);
  if (loginLimited(ip)) return res.status(429).json({ error: 'Çok fazla deneme, lütfen sonra tekrar deneyin.' });
  if (!rateHit('register:' + ip, 10, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Çok fazla kayıt denemesi. Lütfen sonra tekrar deneyin.' });
  }
  if (!verifyCaptcha(req.body?.captchaId, req.body?.captchaAnswer)) {
    return res.status(400).json({ error: 'Güvenlik kodu hatalı veya süresi doldu.', captcha: true });
  }
  const instName = String(req.body?.institutionName || '').trim();
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim() || null;
  const password = String(req.body?.password || '');
  if (!instName || !name || !email) {
    return res.status(400).json({ error: 'Eksik veya geçersiz bilgi.' });
  }
  const pwErr = validatePassword(password);
  if (pwErr) return res.status(400).json({ error: pwErr });
  if (db.prepare('SELECT 1 FROM Users WHERE LOWER(email) = ?').get(email)) {
    return res.status(409).json({ error: 'Bu e-posta ile zaten bir hesap var.' });
  }
  const code = generateCode(instName);
  const tx = db.transaction(() => {
    const info = db
      .prepare('INSERT INTO Institutions (name, code, email, phone, active) VALUES (?,?,?,?,1)')
      .run(instName, code, email, phone);
    const instId = Number(info.lastInsertRowid);
    const p = PACKAGES.trial;
    db.prepare(
      'INSERT INTO Licenses (institution_id, package, start_date, end_date, max_books, max_members) VALUES (?,?,?,?,?,?)'
    ).run(instId, 'trial', today(), addDays(today(), p.days), p.maxBooks, p.maxMembers);
    const uid = 'U_' + crypto.randomBytes(5).toString('hex');
    db.prepare(
      `INSERT INTO Users (id,name,email,password_hash,role,licenseDuration,licenseStartDate,licenseEndDate,panelTitle,panelSubtitle,tenantId,institution_id,active)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`
    ).run(uid, name, email, bcrypt.hashSync(password, 10), 'Admin', 'Deneme', today(), addDays(today(), p.days), instName, 'Otomasyon Paneli', String(instId), instId);
    db.prepare('INSERT INTO Settings (tenantId, "key", value) VALUES (?,?,?)').run(String(instId), 'dailyFineRate', '5.0');
    return { instId, uid };
  });
  const { uid } = tx();
  loginFail(ip);
  const row = db.prepare('SELECT * FROM Users WHERE id = ?').get(uid) as any;
  const token = createSession(uid);
  const st = licenseStatus(row.institution_id);
  res.json({ token, user: toUserDTO(row), license: st });
});

app.get('/api/me', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const st = licenseStatus(user.institution_id);
  const inst = db.prepare('SELECT * FROM Institutions WHERE id = ?').get(user.institution_id) as any;
  const isSuper = (user.role || '').trim() === 'super_admin';
  res.json({
    user: toUserDTO(user),
    license: st,
    institution: inst,
    twoFactorEnabled: !!user.totp_enabled,
    superAdminPath: isSuper ? getSuperAdminPath() : undefined,
  });
});

app.get('/api/license', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const st = licenseStatus(user.institution_id);
  const counts = institutionCounts(user.institution_id);
  const pkg = st.active?.package || st.license?.package;
  res.json({
    ...st,
    counts,
    packageName: pkg ? PACKAGES[pkg as PackageKey]?.name || pkg : null,
    features: st.features,
    limits: { maxBooks: st.maxBooks, maxMembers: st.maxMembers, maxStaff: st.maxStaff },
  });
});

app.post('/api/logout', (req, res) => {
  const auth = req.headers['authorization'];
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    db.prepare('DELETE FROM Sessions WHERE token = ?').run(auth.slice(7).trim());
  }
  res.json({ ok: true });
});

// ================= API: Güvenlik (2FA / parola) =================
app.get('/api/2fa/status', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  res.json({ enabled: !!user.totp_enabled });
});

app.post('/api/2fa/setup', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const secret = newTotpSecret();
  // Gizli anahtar henüz etkin değil; kurulum tamamlanınca kaydedilir
  const label = encodeURIComponent(`Polimersoft Kütüphane:${user.email}`);
  const otpauth = `otpauth://totp/${label}?secret=${secret}&issuer=Polimersoft&algorithm=SHA1&digits=6&period=30`;
  res.json({ secret, otpauth });
});

app.post('/api/2fa/enable', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const secret = String(req.body?.secret || '');
  const code = String(req.body?.code || '');
  if (!secret || !verifyTotp(secret, code)) {
    return res.status(400).json({ error: 'Kod doğrulanamadı. Uygulamadaki 6 haneli kodu girin.' });
  }
  db.prepare('UPDATE Users SET totp_secret = ?, totp_enabled = 1 WHERE id = ?').run(secret, user.id);
  res.json({ ok: true });
});

app.post('/api/2fa/disable', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const code = String(req.body?.code || '');
  if (!user.totp_enabled) return res.json({ ok: true });
  if (!verifyTotp(user.totp_secret, code)) {
    return res.status(400).json({ error: 'Kod doğrulanamadı.' });
  }
  db.prepare('UPDATE Users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?').run(user.id);
  res.json({ ok: true });
});

app.post('/api/change-password', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const current = String(req.body?.currentPassword || '');
  const nextPw = String(req.body?.newPassword || '');
  if (!bcrypt.compareSync(current, user.password_hash || '')) {
    return res.status(400).json({ error: 'Mevcut şifre hatalı.' });
  }
  const pwErr = validatePassword(nextPw);
  if (pwErr) return res.status(400).json({ error: pwErr });
  db.prepare('UPDATE Users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(nextPw, 10), user.id);
  // Diğer oturumları kapat, aktif oturum kalsın
  res.json({ ok: true });
});


// ================= API: Veri (kurum izole) =================
// Denetim kaydı yalnızca sunucu tarafından yazılır (istemci log gönderemez).
function auditLog(user: any, action: string, details: string) {
  try {
    db.prepare(
      'INSERT INTO Logs (id,timestamp,action,"user",details,tenantId,institution_id) VALUES (?,?,?,?,?,?,?)'
    ).run(
      'L_' + crypto.randomBytes(6).toString('hex'),
      new Date().toISOString().replace('T', ' ').substring(0, 19),
      action,
      user?.name || 'Sistem',
      details,
      String(user?.institution_id ?? ''),
      user?.institution_id ?? null
    );
  } catch {
    /* kayıt başarısızsa işlemi engelleme */
  }
}

function blockedByLicense(user: any): { blocked: boolean; reason?: string } {
  if ((user.role || '').trim() === 'super_admin') return { blocked: false };
  const st = licenseStatus(user.institution_id);
  if (st.expired) return { blocked: true, reason: 'Lisans süreniz doldu' };
  const inst = db.prepare('SELECT active FROM Institutions WHERE id = ?').get(user.institution_id) as any;
  if (!inst || !inst.active) return { blocked: true, reason: 'Kurum askıya alındı' };
  return { blocked: false };
}

app.get('/api/data', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const iid = user.institution_id;
  const role = (user.role || '').trim();
  const isSuper = role === 'super_admin';
  try {
    const books = db.prepare('SELECT * FROM Books WHERE institution_id = ?').all(iid);
    const members = db.prepare('SELECT * FROM Members WHERE institution_id = ?').all(iid);
    const borrows = db.prepare('SELECT * FROM Borrows WHERE institution_id = ?').all(iid);
    // Denetim kayıtları: herkes yalnızca kendi işlemlerini görür; tüm kurumu yalnızca
    // SaaS sahibi (super_admin) görebilir. Kurum yöneticisi de başkalarınınkini göremez.
    const logs = isSuper
      ? db.prepare('SELECT * FROM Logs WHERE institution_id = ? ORDER BY timestamp DESC').all(iid)
      : db.prepare('SELECT * FROM Logs WHERE institution_id = ? AND "user" = ? ORDER BY timestamp DESC').all(iid, user.name);
    const settingsRows = db.prepare('SELECT * FROM Settings WHERE tenantId = ?').all(String(iid)) as any[];
    const users = isSuper
      ? db.prepare('SELECT * FROM Users').all()
      : db.prepare('SELECT * FROM Users WHERE institution_id = ?').all(iid);
    const settingsObj: Record<string, any> = {};
    for (const r of settingsRows) settingsObj[r.key] = r.key === 'dailyFineRate' ? parseFloat(r.value) || 5.0 : r.value;
    res.json({
      books,
      members,
      borrows,
      logs,
      users: (users as any[]).map(toUserDTO),
      settings: settingsObj,
      license: compatLicense(iid),
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/sync', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const gate = blockedByLicense(user);
  if (gate.blocked) return res.status(403).json({ error: gate.reason });
  const iid = user.institution_id;
  const role = (user.role || '').trim();
  const isSuper = role === 'super_admin';
  const { type, data } = req.body || {};

  // ---- Yetki: bütünlük koruması ----
  // Müşteri salt-okunurdur; hiçbir veriyi yazamaz.
  if (role === 'Müşteri') {
    return res.status(403).json({ success: false, error: 'Yetkisiz' });
  }
  // Denetim kayıtlarını istemci yazamaz/silemez (yalnızca sunucu yazar; süper admin tam yedek geri yükleme yapabilir)
  if (type === 'logs' && !isSuper) {
    return res.status(403).json({ success: false, error: 'Denetim kayıtları değiştirilemez' });
  }
  // Kullanıcı ve sistem ayarlarını yalnızca kurum yöneticisi / süper admin değiştirebilir
  if ((type === 'users' || type === 'settings') && !(isSuper || role === 'Admin')) {
    return res.status(403).json({ success: false, error: 'Yetkisiz' });
  }

  // Limitler: bugünkü aktif döneme göre (eski paketin kalan günleri eski limitleri korur)
  const activeLic = effectiveLicense(iid);
  const activePlan = getPlan(activeLic?.package);
  const maxBooks = activePlan.maxBooks;
  const maxMembers = activePlan.maxMembers;
  const maxStaff = activePlan.maxStaff;

  try {
    const run = db.transaction(() => {
      if (type === 'books') {
        if (maxBooks != null && Array.isArray(data) && data.length > maxBooks) {
          throw new Error(`${activePlan.name} paketinde en fazla ${maxBooks} kitap ekleyebilirsiniz. Üst pakete geçmek için bizimle iletişime geçin.`);
        }
        db.prepare('DELETE FROM Books WHERE institution_id = ?').run(iid);
        const stmt = db.prepare(`INSERT INTO Books (id,title,author,isbn,category,publisher,publishYear,totalStock,availableStock,shelf,addedDate,barcode,tenantId,institution_id)
          VALUES (@id,@title,@author,@isbn,@category,@publisher,@publishYear,@totalStock,@availableStock,@shelf,@addedDate,@barcode,@tenantId,@institution_id)`);
        for (const it of data || []) stmt.run({ ...it, barcode: it.barcode || '', tenantId: String(iid), institution_id: iid });
      } else if (type === 'members') {
        if (maxMembers != null && Array.isArray(data) && data.length > maxMembers) {
          throw new Error(`${activePlan.name} paketinde en fazla ${maxMembers} üye kaydı oluşturabilirsiniz. Üst pakete geçmek için bizimle iletişime geçin.`);
        }
        db.prepare('DELETE FROM Members WHERE institution_id = ?').run(iid);
        const stmt = db.prepare(`INSERT INTO Members (id,name,surname,tcNo,phone,email,registrationDate,status,tenantId,institution_id)
          VALUES (@id,@name,@surname,@tcNo,@phone,@email,@registrationDate,@status,@tenantId,@institution_id)`);
        for (const it of data || []) stmt.run({ ...it, tenantId: String(iid), institution_id: iid });
      } else if (type === 'borrows') {
        db.prepare('DELETE FROM Borrows WHERE institution_id = ?').run(iid);
        const stmt = db.prepare(`INSERT INTO Borrows (id,bookId,bookTitle,memberId,memberName,borrowDate,dueDate,returnDate,status,fine,tenantId,institution_id)
          VALUES (@id,@bookId,@bookTitle,@memberId,@memberName,@borrowDate,@dueDate,@returnDate,@status,@fine,@tenantId,@institution_id)`);
        for (const it of data || []) stmt.run({ ...it, fine: Number(it.fine) || 0, tenantId: String(iid), institution_id: iid });
      } else if (type === 'users') {
        const incoming: any[] = data || [];
        // Personel (yönetici + görevli) limiti
        const incomingStaff = incoming.filter((u) => {
          const r = String(u.role || '').trim();
          return r === 'Admin' || r === 'Görevli';
        }).length;
        if (maxStaff != null && incomingStaff > maxStaff) {
          throw new Error(`${activePlan.name} paketinde en fazla ${maxStaff} personel (yönetici/görevli) yetkilendirebilirsiniz. Üst pakete geçmek için bizimle iletişime geçin.`);
        }
        const upsert = db.prepare(`
          INSERT INTO Users (id,name,email,password_hash,role,licenseDuration,licenseStartDate,licenseEndDate,panelTitle,panelSubtitle,profilePic,themeColor,tenantId,institution_id,active)
          VALUES (@id,@name,@email,@password_hash,@role,@licenseDuration,@licenseStartDate,@licenseEndDate,@panelTitle,@panelSubtitle,@profilePic,@themeColor,@tenantId,@institution_id,1)
          ON CONFLICT(id) DO UPDATE SET
            name=excluded.name, email=excluded.email, role=excluded.role,
            licenseDuration=excluded.licenseDuration, licenseStartDate=excluded.licenseStartDate,
            licenseEndDate=excluded.licenseEndDate, panelTitle=excluded.panelTitle,
            panelSubtitle=excluded.panelSubtitle, profilePic=excluded.profilePic,
            themeColor=excluded.themeColor,
            password_hash=CASE WHEN excluded.password_hash != '' THEN excluded.password_hash ELSE Users.password_hash END
        `);
        for (const item of incoming) {
          // Kurum yöneticisi yalnızca kendi kurumuna kullanıcı ekleyebilir
          const targetIid = isSuper ? (item.institution_id || iid) : iid;
          const pw = item.password && String(item.password).length > 0 ? bcrypt.hashSync(String(item.password), 10) : '';
          const lic = effectiveLicense(targetIid);
          const licPkgName = lic ? (PACKAGES[lic.package as PackageKey]?.name || lic.package) : null;
          upsert.run({
            id: item.id,
            name: item.name ?? null,
            email: item.email ?? null,
            password_hash: pw,
            role: item.role ?? null,
            licenseDuration: item.licenseDuration || licPkgName || null,
            licenseStartDate: item.licenseStartDate || lic?.start_date || null,
            licenseEndDate: item.licenseEndDate || lic?.end_date || null,
            panelTitle: item.panelTitle || 'LIBRA-PRO',
            panelSubtitle: item.panelSubtitle || 'Otomasyon Paneli',
            profilePic: item.photo || item.profilePic || null,
            themeColor: item.themeColor || null,
            tenantId: String(targetIid),
            institution_id: targetIid,
          });
        }
        const ids: string[] = incoming.map((u) => u.id).filter(Boolean);
        if (ids.length > 0) {
          const ph = ids.map(() => '?').join(',');
          if (isSuper) {
            db.prepare(`DELETE FROM Users WHERE role != 'super_admin' AND id NOT IN (${ph})`).run(...ids);
          } else {
            db.prepare(`DELETE FROM Users WHERE institution_id = ? AND role != 'super_admin' AND id NOT IN (${ph})`).run(iid, ...ids);
          }
        }
      } else if (type === 'logs') {
        // Yalnızca süper admin (tam yedek geri yükleme); normal akışta sunucu yazar
        db.prepare('DELETE FROM Logs WHERE institution_id = ?').run(iid);
        const stmt = db.prepare(`INSERT INTO Logs (id,timestamp,action,"user",details,tenantId,institution_id)
          VALUES (@id,@timestamp,@action,@user,@details,@tenantId,@institution_id)`);
        for (const it of data || []) stmt.run({ ...it, tenantId: String(iid), institution_id: iid });
      } else if (type === 'settings') {
        db.prepare('DELETE FROM Settings WHERE tenantId = ?').run(String(iid));
        const stmt = db.prepare('INSERT INTO Settings (tenantId, "key", value) VALUES (?,?,?)');
        for (const [k, v] of Object.entries(data || {})) stmt.run(String(iid), k, String(v));
      }

      // Sunucu tarafı denetim kaydı (istemciye güvenmeden)
      const n = Array.isArray(data) ? data.length : 0;
      const auditMap: Record<string, [string, string]> = {
        books: ['KİTAP_GÜNCELLEME', `Kitap envanteri güncellendi (${n} kayıt).`],
        members: ['ÜYE_GÜNCELLEME', `Üye listesi güncellendi (${n} kayıt).`],
        borrows: ['ÖDÜNÇ_GÜNCELLEME', `Ödünç/iade kayıtları güncellendi (${n} kayıt).`],
        users: ['KULLANICI_GÜNCELLEME', `Kullanıcılar güncellendi (${n} kayıt).`],
        settings: ['SİSTEM_AYARI', 'Sistem ayarları güncellendi.'],
        logs: ['DENETİM_GERİ_YÜKLEME', 'Denetim kayıtları yedekten geri yüklendi.'],
      };
      if (auditMap[type]) auditLog(user, auditMap[type][0], auditMap[type][1]);
    });
    run();
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, error: (err as Error).message });
  }
});

app.put('/api/users/:id', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const gate = blockedByLicense(user);
  if (gate.blocked) return res.status(403).json({ error: gate.reason });
  const { id } = req.params;
  const u = req.body || {};
  const role = (user.role || '').trim();
  const isSuper = role === 'super_admin';
  const isAdmin = role === 'Admin';
  const target = db.prepare('SELECT * FROM Users WHERE id = ?').get(id) as any;
  if (!target) return res.status(404).json({ error: 'Kullanıcı yok' });

  // Yetki: süper admin herkesi; kurum yöneticisi kendi kurumunu; diğerleri yalnızca kendini düzenler
  if (!isSuper) {
    if (target.institution_id !== user.institution_id) return res.status(403).json({ error: 'Yetkisiz' });
    if (!isAdmin && target.id !== user.id) return res.status(403).json({ error: 'Yetkisiz' });
  }
  // Süper admin hesabını yalnızca süper admin düzenleyebilir
  if ((target.role || '').trim() === 'super_admin' && !isSuper) {
    return res.status(403).json({ error: 'Yetkisiz' });
  }

  // Yetki yükseltme engeli: süper admin olmayan biri rolü super_admin yapamaz
  let newRole = u.role ?? target.role;
  if (!isSuper && String(newRole).trim() === 'super_admin') newRole = target.role;
  // Kendini düzenleyen yönetici olmayan kullanıcı rol/lisans/active değiştiremez
  const selfNonAdmin = !isSuper && !isAdmin && target.id === user.id;

  // E-posta benzersizliği
  const newEmail = String(u.email ?? target.email ?? '').trim().toLowerCase();
  if (newEmail && newEmail !== String(target.email || '').trim().toLowerCase()) {
    const dup = db.prepare('SELECT id FROM Users WHERE LOWER(email) = ? AND id != ?').get(newEmail, id);
    if (dup) return res.status(409).json({ error: 'Bu e-posta başka bir kullanıcıda kayıtlı' });
  }

  // Şifre: body'de dolu bir password geldiyse hashlenir (boşsa mevcut korunur)
  let pwHash = target.password_hash;
  if (typeof u.password === 'string' && u.password.trim().length > 0) {
    pwHash = bcrypt.hashSync(u.password.trim(), 10);
  }

  try {
    db.prepare(`UPDATE Users SET
        name=@name, email=@email, role=@role,
        licenseDuration=@licenseDuration, licenseStartDate=@licenseStartDate,
        licenseEndDate=@licenseEndDate, panelTitle=@panelTitle,
        panelSubtitle=@panelSubtitle, profilePic=@profilePic,
        themeColor=@themeColor, password_hash=@password_hash, active=@active
      WHERE id=@id`).run({
      id,
      name: u.name ?? target.name ?? null,
      email: newEmail || target.email || null,
      role: selfNonAdmin ? target.role : (newRole ?? target.role),
      licenseDuration: selfNonAdmin ? target.licenseDuration : (u.licenseDuration ?? target.licenseDuration ?? null),
      licenseStartDate: selfNonAdmin ? target.licenseStartDate : (u.licenseStartDate ?? target.licenseStartDate ?? null),
      licenseEndDate: selfNonAdmin ? target.licenseEndDate : (u.licenseEndDate ?? target.licenseEndDate ?? null),
      panelTitle: u.panelTitle ?? target.panelTitle ?? 'LIBRA-PRO',
      panelSubtitle: u.panelSubtitle ?? target.panelSubtitle ?? 'Otomasyon Paneli',
      profilePic: u.photo || u.profilePic || target.profilePic || null,
      themeColor: u.themeColor ?? target.themeColor ?? null,
      password_hash: pwHash,
      active: isSuper && u.active !== undefined ? (u.active ? 1 : 0) : (target.active ?? 1),
    });
    const updated = db.prepare('SELECT * FROM Users WHERE id = ?').get(id) as any;
    res.json({ success: true, user: toUserDTO(updated) });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Kullanıcı silme (süper admin: herkesi; kurum yöneticisi: kendi kurumunu)
app.delete('/api/users/:id', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const { id } = req.params;
  const role = (user.role || '').trim();
  const isSuper = role === 'super_admin';
  const isAdmin = role === 'Admin';
  if (!isSuper && !isAdmin) return res.status(403).json({ error: 'Yetkisiz' });
  if (id === user.id) return res.status(400).json({ error: 'Kendi hesabınızı silemezsiniz.' });
  const target = db.prepare('SELECT * FROM Users WHERE id = ?').get(id) as any;
  if (!target) return res.status(404).json({ error: 'Kullanıcı yok' });
  if (!isSuper) {
    if (target.institution_id !== user.institution_id) return res.status(403).json({ error: 'Yetkisiz' });
    if ((target.role || '').trim() === 'super_admin') return res.status(403).json({ error: 'Yetkisiz' });
  }
  const instId = target.institution_id ?? null;
  let institutionRemoved = false;
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM Sessions WHERE user_id = ?').run(id);
    db.prepare('DELETE FROM Users WHERE id = ?').run(id);
    // Kurumun başka kullanıcısı kalmadıysa sahipsiz kalmasın: kurumu ve verilerini temizle
    if (instId != null) {
      const left = (db.prepare('SELECT COUNT(*) c FROM Users WHERE institution_id = ?').get(instId) as any).c;
      if (left === 0) {
        db.prepare('DELETE FROM Books WHERE institution_id = ?').run(instId);
        db.prepare('DELETE FROM Members WHERE institution_id = ?').run(instId);
        db.prepare('DELETE FROM Borrows WHERE institution_id = ?').run(instId);
        db.prepare('DELETE FROM Logs WHERE institution_id = ?').run(instId);
        db.prepare('DELETE FROM Licenses WHERE institution_id = ?').run(instId);
        db.prepare('DELETE FROM Settings WHERE tenantId = ?').run(String(instId));
        db.prepare('DELETE FROM Institutions WHERE id = ?').run(instId);
        institutionRemoved = true;
      }
    }
  });
  tx();
  res.json({ ok: true, institutionRemoved });
});

// Kullanıcının kendi hesabını düzenlemesi (ad, e-posta, şifre)
app.put('/api/profile', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const name = String(req.body?.name ?? user.name ?? '').trim();
  const email = String(req.body?.email ?? user.email ?? '').trim().toLowerCase();
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (!name || !email) return res.status(400).json({ error: 'Ad ve e-posta zorunludur.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Geçerli bir e-posta girin.' });
  const dup = db.prepare('SELECT id FROM Users WHERE LOWER(email) = ? AND id != ?').get(email, user.id);
  if (dup) return res.status(409).json({ error: 'Bu e-posta başka bir hesapta kayıtlı.' });

  let pwHash: string | null = null;
  if (newPassword) {
    if (!bcrypt.compareSync(currentPassword, user.password_hash || '')) {
      return res.status(400).json({ error: 'Mevcut şifre hatalı.' });
    }
    const pwErr = validatePassword(newPassword);
    if (pwErr) return res.status(400).json({ error: pwErr });
    pwHash = bcrypt.hashSync(newPassword, 10);
  }
  if (pwHash) {
    db.prepare('UPDATE Users SET name = ?, email = ?, password_hash = ? WHERE id = ?').run(name, email, pwHash, user.id);
  } else {
    db.prepare('UPDATE Users SET name = ?, email = ? WHERE id = ?').run(name, email, user.id);
  }
  const updated = db.prepare('SELECT * FROM Users WHERE id = ?').get(user.id) as any;
  res.json({ ok: true, user: toUserDTO(updated) });
});

// ================= API: Süper Admin =================
app.get('/api/super-admin/institutions', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const rows = db.prepare('SELECT * FROM Institutions ORDER BY id DESC').all() as any[];
  const list = rows.map((i) => {
    const st = licenseStatus(i.id);
    const counts = institutionCounts(i.id);
    return {
      id: i.id,
      name: i.name,
      code: i.code,
      email: i.email,
      phone: i.phone,
      active: !!i.active,
      createdAt: i.created_at,
      package: st.active?.package || st.license?.package || null,
      packageName: (() => { const k = st.active?.package || st.license?.package; return k ? PACKAGES[k as PackageKey]?.name || k : null; })(),
      endDate: st.license?.end_date || null,
      daysLeft: st.daysLeft,
      level: st.level,
      maxBooks: st.active?.max_books ?? null,
      maxMembers: st.active?.max_members ?? null,
      bookCount: counts.books,
      memberCount: counts.members,
    };
  });
  res.json({ institutions: list, packages: PACKAGES });
});

app.get('/api/super-admin/institutions/:id/users', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'institutionId gerekli' });
  const rows = db.prepare('SELECT * FROM Users WHERE institution_id = ? ORDER BY id').all(id) as any[];
  res.json({ users: rows.map(toUserDTO) });
});

app.post('/api/super-admin/extend', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const institutionId = Number(req.body?.institutionId);
  const pkgKey = String(req.body?.package || '') as PackageKey | 'custom';
  const customDays = Number(req.body?.days);
  if (!institutionId) return res.status(400).json({ error: 'institutionId gerekli' });
  const inst = db.prepare('SELECT id FROM Institutions WHERE id = ?').get(institutionId);
  if (!inst) return res.status(404).json({ error: 'Kurum yok' });

  let days: number;
  let maxBooks: number | null;
  let maxMembers: number | null;
  let pkgName: string;
  if (pkgKey === 'custom') {
    days = Math.max(1, customDays || 30);
    maxBooks = req.body?.maxBooks != null && req.body.maxBooks !== '' ? Number(req.body.maxBooks) : null;
    maxMembers = req.body?.maxMembers != null && req.body.maxMembers !== '' ? Number(req.body.maxMembers) : null;
    pkgName = 'custom';
  } else {
    const p = PACKAGES[pkgKey];
    if (!p) return res.status(400).json({ error: 'Geçersiz paket' });
    days = customDays && customDays > 0 ? customDays : p.days;
    maxBooks = p.maxBooks;
    maxMembers = p.maxMembers;
    pkgName = pkgKey;
  }
  // Dönemler üst üste binmesin: mevcut erişim sürüyorsa yeni paket, mevcut bitişten
  // sonraki gün başlar. Böylece kalan günler eski paketin limitlerini korur; yalnızca
  // yeni satın alınan süre yeni paketin limitlerini alır.
  const cur = getLicense(institutionId);
  const stillCovered = cur && daysBetween(today(), cur.end_date) >= 0;
  const startDate = stillCovered ? addDays(cur.end_date, 1) : today();
  const end = addDays(startDate, days);
  db.prepare(
    'INSERT INTO Licenses (institution_id, package, start_date, end_date, max_books, max_members, note) VALUES (?,?,?,?,?,?,?)'
  ).run(institutionId, pkgName, startDate, end, maxBooks, maxMembers, req.body?.note || null);
  res.json({ ok: true, startDate, endDate: end });
});

app.post('/api/super-admin/institution', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const phone = String(req.body?.phone || '').trim() || null;
  const adminName = String(req.body?.adminName || '').trim();
  const adminPassword = String(req.body?.adminPassword || '');
  const pkgKey = (String(req.body?.package || 'trial') as PackageKey);
  if (!name || !email || !adminName) {
    return res.status(400).json({ error: 'Eksik alan' });
  }
  const pwErr = validatePassword(adminPassword);
  if (pwErr) return res.status(400).json({ error: pwErr });
  if (db.prepare('SELECT 1 FROM Users WHERE LOWER(email) = ?').get(email)) {
    return res.status(409).json({ error: 'Bu e-posta zaten kullanımda' });
  }
  const p = PACKAGES[pkgKey] || PACKAGES.trial;
  const code = generateCode(name);
  const tx = db.transaction(() => {
    const info = db.prepare('INSERT INTO Institutions (name, code, email, phone, active) VALUES (?,?,?,?,1)').run(name, code, email, phone);
    const instId = Number(info.lastInsertRowid);
    db.prepare('INSERT INTO Licenses (institution_id, package, start_date, end_date, max_books, max_members) VALUES (?,?,?,?,?,?)').run(
      instId, pkgKey, today(), addDays(today(), p.days), p.maxBooks, p.maxMembers
    );
    const uid = 'U_' + crypto.randomBytes(5).toString('hex');
    db.prepare(
      `INSERT INTO Users (id,name,email,password_hash,role,licenseDuration,licenseStartDate,licenseEndDate,panelTitle,panelSubtitle,tenantId,institution_id,active)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`
    ).run(uid, adminName, email, bcrypt.hashSync(adminPassword, 10), 'Admin', p.name, today(), addDays(today(), p.days), name, 'Otomasyon Paneli', String(instId), instId);
    db.prepare('INSERT INTO Settings (tenantId, "key", value) VALUES (?,?,?)').run(String(instId), 'dailyFineRate', '5.0');
    return instId;
  });
  const instId = tx();
  res.json({ ok: true, institutionId: instId, code });
});

app.post('/api/super-admin/toggle', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const institutionId = Number(req.body?.institutionId);
  const active = !!req.body?.active;
  if (!institutionId) return res.status(400).json({ error: 'institutionId gerekli' });
  db.prepare('UPDATE Institutions SET active = ? WHERE id = ?').run(active ? 1 : 0, institutionId);
  res.json({ ok: true });
});

app.post('/api/super-admin/reset-password', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email) return res.status(400).json({ error: 'Eksik alan' });
  const pwErr = validatePassword(password);
  if (pwErr) return res.status(400).json({ error: pwErr });
  const u = db.prepare('SELECT id FROM Users WHERE LOWER(email) = ?').get(email) as any;
  if (!u) return res.status(404).json({ error: 'Kullanıcı yok' });
  db.prepare('UPDATE Users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 10), u.id);
  res.json({ ok: true });
});

// Tam sistem yedeği (yalnızca süper admin)
// Not: password_hash dahil edilir ki geri yükleme birebir çalışsın. Dosya gizli tutulmalıdır.
app.get('/api/super-admin/full-backup', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const dump = {
    version: 1,
    app: 'polimersoft-kutuphane',
    generatedAt: new Date().toISOString(),
    institutions: db.prepare('SELECT * FROM Institutions').all(),
    licenses: db.prepare('SELECT * FROM Licenses').all(),
    users: db.prepare('SELECT * FROM Users').all(),
    books: db.prepare('SELECT * FROM Books').all(),
    members: db.prepare('SELECT * FROM Members').all(),
    borrows: db.prepare('SELECT * FROM Borrows').all(),
    logs: db.prepare('SELECT * FROM Logs').all(),
    settings: db.prepare('SELECT * FROM Settings').all(),
    siteSettings: db.prepare('SELECT * FROM site_settings').all(),
  };
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', `attachment; filename="kutuphane-full-backup-${today()}.json"`);
  res.send(JSON.stringify(dump, null, 2));
});

// Tam yedeği geri yükle (yalnızca süper admin). Mevcut veriyi değiştirir.
app.post('/api/super-admin/restore', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const dump = req.body;
  if (!dump || dump.app !== 'polimersoft-kutuphane' || !Array.isArray(dump.institutions)) {
    return res.status(400).json({ error: 'Geçersiz yedek dosyası. Bu uygulamanın tam yedeği olmalı.' });
  }
  try {
    const run = db.transaction(() => {
      db.prepare('DELETE FROM Books').run();
      db.prepare('DELETE FROM Members').run();
      db.prepare('DELETE FROM Borrows').run();
      db.prepare('DELETE FROM Logs').run();
      db.prepare('DELETE FROM Settings').run();
      db.prepare('DELETE FROM Licenses').run();
      db.prepare('DELETE FROM Users').run();
      db.prepare('DELETE FROM Institutions').run();
      db.prepare('DELETE FROM Sessions').run();
      try { db.prepare('DELETE FROM site_settings').run(); } catch { /* ignore */ }

      const ins = (rows: any[], table: string) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        for (const row of rows) {
          const keys = Object.keys(row).filter((k) => row[k] !== undefined);
          const cols = keys.map((k) => `"${k}"`).join(',');
          const ph = keys.map(() => '?').join(',');
          try {
            db.prepare(`INSERT INTO ${table} (${cols}) VALUES (${ph})`).run(...keys.map((k) => row[k]));
          } catch { /* uyumsuz satırı atla */ }
        }
      };

      ins(dump.institutions, 'Institutions');
      ins(dump.licenses, 'Licenses');
      ins(dump.users, 'Users');
      ins(dump.books, 'Books');
      ins(dump.members, 'Members');
      ins(dump.borrows, 'Borrows');
      ins(dump.logs, 'Logs');
      ins(dump.settings, 'Settings');
      if (Array.isArray(dump.siteSettings)) ins(dump.siteSettings, 'site_settings');
    });
    run();
    // Güvenlik: süper adminin bu oturumu hariç herkesin oturumu düştü; kullanıcı yeniden giriş yapmalı
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.get('/api/health', (_req, res) => {
  try {
    db.prepare('SELECT 1').get();
    res.json({ ok: true, db: 'sqlite', time: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ ok: false, error: (err as Error).message });
  }
});

// Herkese açık site bilgisi (landing WhatsApp butonu + hakkımızda/iletişim için)
app.get('/api/public/site', (_req, res) => {
  res.json({ whatsapp: whatsappConfig(), content: siteContent() });
});

// Süper admin: site ayarları
app.get('/api/super-admin/site-settings', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  res.json({
    whatsapp_number: getSiteSetting('whatsapp_number'),
    whatsapp_message: getSiteSetting('whatsapp_message'),
    whatsapp_enabled: getSiteSetting('whatsapp_enabled') !== '0',
    resolved: whatsappConfig(),
    content: siteContent(),
  });
});

app.post('/api/super-admin/site-settings', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const b = req.body || {};
  const hasWa = b.whatsapp_number !== undefined || b.whatsapp_message !== undefined || b.whatsapp_enabled !== undefined;
  if (hasWa) {
    const number = String(b.whatsapp_number ?? getSiteSetting('whatsapp_number')).replace(/[^\d]/g, '').slice(0, 20);
    const message = String(b.whatsapp_message ?? getSiteSetting('whatsapp_message')).slice(0, 300);
    const enabled = b.whatsapp_enabled !== false;
    setSiteSetting('whatsapp_number', number);
    setSiteSetting('whatsapp_message', message);
    setSiteSetting('whatsapp_enabled', enabled && number.length >= 10 ? '1' : '0');
  }

  // Hakkımızda / İletişim içeriği (gönderildiyse güncelle)
  const c = b.content || b;
  const setIf = (key: string, val: any, max: number) => {
    if (val !== undefined && val !== null) setSiteSetting(key, String(val).slice(0, max));
  };
  setIf('about_title', c.aboutTitle, 120);
  setIf('about_text', c.aboutText, 4000);
  setIf('contact_title', c.contactTitle, 120);
  setIf('contact_text', c.contactText, 2000);
  setIf('contact_email', c.contactEmail, 200);
  setIf('contact_phone', c.contactPhone, 60);
  setIf('contact_address', c.contactAddress, 300);

  res.json({ ok: true, resolved: whatsappConfig(), content: siteContent() });
});

// ================= Bot koruması & gizli süper admin yolu =================
app.get('/api/captcha', (req, res) => {
  if (!rateHit('captcha:' + clientIp(req), 80, 10 * 60 * 1000)) {
    return res.status(429).json({ error: 'Çok fazla istek. Lütfen sonra tekrar deneyin.' });
  }
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.json(createCaptcha());
});

// ================= İletişim formu (info@polimersoft.com'a e-posta) =================
let mailTransport: nodemailer.Transporter | null = null;
function getMailTransport(): nodemailer.Transporter | null {
  const host = process.env.SMTP_HOST || 'email.polimersoft.com';
  const pass = process.env.SMTP_PASS || '';
  if (!host || !pass) return null;
  if (!mailTransport) {
    const portNum = Number(process.env.SMTP_PORT || 587);
    mailTransport = nodemailer.createTransport({
      host,
      port: portNum,
      secure: portNum === 465,
      requireTLS: portNum === 587,
      auth: { user: process.env.SMTP_USER || CONTACT_EMAIL, pass },
    });
  }
  return mailTransport;
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/contact', async (req, res) => {
  const ip = clientIp(req);
  if (!rateHit('contact:' + ip, 5, 10 * 60 * 1000)) {
    return res.status(429).json({ error: 'Çok fazla mesaj gönderildi. Lütfen biraz sonra tekrar deneyin.' });
  }
  if (!verifyCaptcha(req.body?.captchaId, req.body?.captchaAnswer)) {
    return res.status(400).json({ error: 'Güvenlik kodu hatalı veya süresi doldu.', captcha: true });
  }
  const name = String(req.body?.name || '').trim().slice(0, 120);
  const email = String(req.body?.email || '').trim().toLowerCase().slice(0, 160);
  const phone = String(req.body?.phone || '').trim().slice(0, 40);
  const message = String(req.body?.message || '').trim().slice(0, 4000);
  if (name.length < 2) return res.status(400).json({ error: 'Adınızı girin.' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Geçerli bir e-posta adresi girin.' });
  if (message.length < 5) return res.status(400).json({ error: 'Lütfen mesajınızı yazın.' });

  const transport = getMailTransport();
  if (!transport) {
    return res.status(503).json({ error: 'E-posta servisi şu anda yapılandırılmamış. Lütfen info@polimersoft.com adresine doğrudan yazın.' });
  }
  const to = process.env.MAIL_TO || CONTACT_EMAIL;
  const from = process.env.SMTP_USER || CONTACT_EMAIL;
  const body = [
    'Polimersoft web sitesi iletişim formu',
    '',
    `Ad Soyad: ${name}`,
    `E-posta: ${email}`,
    phone ? `Telefon: ${phone}` : '',
    '',
    'Mesaj:',
    message,
    '',
    `Gönderim: ${new Date().toLocaleString('tr-TR')} · IP: ${ip}`,
  ].filter(Boolean).join('\n');

  try {
    await transport.sendMail({
      from: `"Polimersoft Web" <${from}>`,
      to,
      replyTo: `"${name}" <${email}>`,
      subject: `İletişim Formu — ${name}`,
      text: body,
    });
    auditLog({ name, institution_id: null }, 'ILETISIM_FORMU', `Web formundan mesaj: ${name} <${email}>`);
    res.json({ ok: true });
  } catch (err) {
    console.error('Contact mail error:', (err as Error).message);
    res.status(502).json({ error: 'Mesaj gönderilemedi. Lütfen info@polimersoft.com adresine doğrudan yazın.' });
  }
});

// İstemci, bilinmeyen bir yolun süper admin yolu olup olmadığını buradan öğrenir.
app.get('/api/public/admin-route', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!rateHit('route:' + clientIp(req), 40, 60 * 1000)) return res.json({ ok: false });
  const p = String(req.query.p || '').replace(/^\/+|\/+$/g, '').toLowerCase();
  const target = getSuperAdminPath().toLowerCase();
  let ok = false;
  try {
    const a = Buffer.from(p);
    const b = Buffer.from(target);
    ok = a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
  } catch {
    ok = false;
  }
  res.json({ ok });
});

app.get('/api/super-admin/path', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  res.json({ path: getSuperAdminPath() });
});

app.post('/api/super-admin/path', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  if (!rateHit('pathchange:' + sa.id, 10, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Çok fazla değişiklik. Lütfen sonra deneyin.' });
  }
  const raw = String(req.body?.path || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');
  if (!SUPER_PATH_RE.test(raw) || RESERVED_PATHS.has(raw)) {
    return res.status(400).json({ error: 'Geçersiz yol. 5-40 karakter; küçük harf, rakam ve tire kullanın. "giris", "kayit" gibi ayrılmış yollar kullanılamaz.' });
  }
  const old = getSuperAdminPath();
  setSiteSetting('super_admin_path', raw);
  auditLog(sa, 'SUPER_ADMIN_YOL_DEGISTI', `Süper admin panel yolu değiştirildi: /${old} → /${raw}`);
  res.json({ ok: true, path: raw });
});

// ================= Müşteri: lisans yenileme talepleri =================
app.post('/api/license-request', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  if ((user.role || '').trim() === 'super_admin') {
    return res.status(400).json({ error: 'Süper yönetici talep oluşturmaz.' });
  }
  if (!rateHit('licreq:' + user.institution_id, 6, 60 * 60 * 1000)) {
    return res.status(429).json({ error: 'Çok fazla talep gönderildi. Lütfen bir süre sonra tekrar deneyin.' });
  }
  const pkg = String(req.body?.package || 'monthly');
  const allowed = ['trial', 'monthly', 'quarterly', 'semi_annual', 'annual'];
  const packageKey = allowed.includes(pkg) ? pkg : 'monthly';
  const note = String(req.body?.note || '').trim().slice(0, 1000);
  const info = db
    .prepare(
      "INSERT INTO LicenseRequests (institution_id, user_id, user_name, user_email, package, note, status) VALUES (?,?,?,?,?,?,'pending')"
    )
    .run(user.institution_id, user.id, user.name || '', user.email || '', packageKey, note);
  auditLog(user, 'LISANS_TALEBI', `Lisans yenileme talebi (#${Number(info.lastInsertRowid)}) — paket: ${packageKey}`);
  res.json({ ok: true, id: Number(info.lastInsertRowid) });
});

app.get('/api/license-requests', (req, res) => {
  const user = requireAuth(req, res);
  if (!user) return;
  const rows = db
    .prepare('SELECT id, package, note, status, created_at, resolved_at FROM LicenseRequests WHERE institution_id = ? ORDER BY id DESC LIMIT 20')
    .all(user.institution_id);
  res.json({ requests: rows });
});

app.get('/api/super-admin/license-requests', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const rows = db
    .prepare(
      `SELECT r.id, r.institution_id, r.user_name, r.user_email, r.package, r.note, r.status, r.created_at, r.resolved_at, r.resolved_by,
              i.name AS institution_name, i.code AS institution_code
       FROM LicenseRequests r LEFT JOIN Institutions i ON i.id = r.institution_id
       ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.id DESC LIMIT 200`
    )
    .all();
  res.json({ requests: rows });
});

app.post('/api/super-admin/license-requests/:id/resolve', (req, res) => {
  const sa = requireSuper(req, res);
  if (!sa) return;
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: 'id gerekli' });
  const row = db.prepare('SELECT * FROM LicenseRequests WHERE id = ?').get(id) as any;
  if (!row) return res.status(404).json({ error: 'Talep bulunamadı' });
  const action = String(req.body?.action || '');

  if (action === 'reject') {
    db.prepare("UPDATE LicenseRequests SET status='rejected', resolved_at=datetime('now'), resolved_by=? WHERE id=?").run(sa.email, id);
    auditLog(sa, 'LISANS_TALEBI_RED', `Talep #${id} reddedildi`);
    return res.json({ ok: true });
  }
  if (action !== 'approve') return res.status(400).json({ error: 'Geçersiz işlem' });

  const pkgKey = String(req.body?.package || row.package || 'monthly') as PackageKey;
  const p = PACKAGES[pkgKey];
  if (!p) return res.status(400).json({ error: 'Geçersiz paket' });
  const cur = getLicense(row.institution_id);
  const stillCovered = cur && daysBetween(today(), cur.end_date) >= 0;
  const startDate = stillCovered ? addDays(cur.end_date, 1) : today();
  const end = addDays(startDate, p.days);
  db.prepare(
    'INSERT INTO Licenses (institution_id, package, start_date, end_date, max_books, max_members, note) VALUES (?,?,?,?,?,?,?)'
  ).run(row.institution_id, pkgKey, startDate, end, p.maxBooks, p.maxMembers, `Talep #${id} onayı`);
  db.prepare("UPDATE LicenseRequests SET status='approved', resolved_at=datetime('now'), resolved_by=? WHERE id=?").run(sa.email, id);
  auditLog(sa, 'LISANS_TALEBI_ONAY', `Talep #${id} onaylandı — ${p.name} (${startDate} → ${end})`);
  res.json({ ok: true, startDate, endDate: end });
});

// ================= Statik =================
const distPath = path.join(__dirname, 'dist');
console.log(`📂 Statik: ${distPath}`);
app.use(express.static(distPath));
app.get('*', (req, res) => {
  if (req.url.startsWith('/api/')) return res.status(404).json({ error: 'API route not found' });
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(port, '0.0.0.0', () => {
  console.log(`🚀 Sunucu çalışıyor: http://0.0.0.0:${port}`);
});

for (const sig of ['SIGTERM', 'SIGINT'] as const) {
  process.on(sig, () => {
    try { db.close(); } catch { /* ignore */ }
    process.exit(0);
  });
}
