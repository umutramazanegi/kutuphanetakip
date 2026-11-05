import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import sql from 'mssql';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Request logging middleware - MOVED TO TOP
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// MSSQL Configuration
const dbConfig: sql.config = {
  user: process.env.DB_USER || 'user_istoc',
  password: process.env.DB_PASSWORD || 'Matematik.1',
  server: process.env.DB_SERVER || '213.142.148.209',
  database: process.env.DB_NAME || 'istoc',
  port: parseInt(process.env.DB_PORT || '1433'),
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
  connectionTimeout: 30000, // 30 seconds
  requestTimeout: 30000,    // 30 seconds
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool: sql.ConnectionPool;

async function connectDB() {
  console.log(`📡 Attempting to connect to MSSQL at ${dbConfig.server}:${dbConfig.port}...`);
  try {
    pool = await sql.connect(dbConfig);
    console.log('✅ Connected to MSSQL Database');
    await initializeDatabase();
  } catch (err) {
    console.error('❌ Database connection failed:', err);
    console.log('⚠️ Continuing server startup without database (limited functionality)...');
    // We don't exit(1) to allow the process to stay alive and potentially retry or at least serve static files
  }
}

async function initializeDatabase() {
  if (!pool) return;
  const queries = [
    // Users Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Users' AND xtype='U')
    CREATE TABLE Users (
      id NVARCHAR(50) PRIMARY KEY,
      name NVARCHAR(100),
      email NVARCHAR(100),
      password NVARCHAR(100),
      role NVARCHAR(50),
      licenseDuration NVARCHAR(50),
      licenseStartDate NVARCHAR(50),
      licenseEndDate NVARCHAR(50),
      panelTitle NVARCHAR(100),
      panelSubtitle NVARCHAR(100),
      photo NVARCHAR(MAX),
      themeColor NVARCHAR(50),
      tenantId NVARCHAR(50)
    )`,
    // Books Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Books' AND xtype='U')
    CREATE TABLE Books (
      id NVARCHAR(50) PRIMARY KEY,
      title NVARCHAR(200),
      author NVARCHAR(200),
      isbn NVARCHAR(50),
      category NVARCHAR(100),
      publisher NVARCHAR(200),
      publishYear INT,
      totalStock INT,
      availableStock INT,
      shelf NVARCHAR(50),
      addedDate NVARCHAR(50),
      barcode NVARCHAR(100),
      tenantId NVARCHAR(50)
    )`,
    // Members Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Members' AND xtype='U')
    CREATE TABLE Members (
      id NVARCHAR(50) PRIMARY KEY,
      name NVARCHAR(100),
      surname NVARCHAR(100),
      tcNo NVARCHAR(20),
      phone NVARCHAR(20),
      email NVARCHAR(100),
      registrationDate NVARCHAR(50),
      status NVARCHAR(50),
      tenantId NVARCHAR(50)
    )`,
    // Borrows Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Borrows' AND xtype='U')
    CREATE TABLE Borrows (
      id NVARCHAR(50) PRIMARY KEY,
      bookId NVARCHAR(50),
      bookTitle NVARCHAR(200),
      memberId NVARCHAR(50),
      memberName NVARCHAR(200),
      borrowDate NVARCHAR(50),
      dueDate NVARCHAR(50),
      returnDate NVARCHAR(50),
      status NVARCHAR(50),
      fine DECIMAL(10, 2),
      tenantId NVARCHAR(50)
    )`,
    // Logs Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Logs' AND xtype='U')
    CREATE TABLE Logs (
      id NVARCHAR(50) PRIMARY KEY,
      timestamp NVARCHAR(50),
      action NVARCHAR(100),
      [user] NVARCHAR(100),
      details NVARCHAR(MAX),
      tenantId NVARCHAR(50)
    )`,
    // Settings Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Settings' AND xtype='U')
    CREATE TABLE Settings (
      tenantId NVARCHAR(50),
      [key] NVARCHAR(100),
      value NVARCHAR(MAX),
      PRIMARY KEY (tenantId, [key])
    )`,
    // License Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='License' AND xtype='U')
    CREATE TABLE License (
      [key] NVARCHAR(100) PRIMARY KEY,
      type NVARCHAR(50),
      ownerName NVARCHAR(200),
      activationDate NVARCHAR(50),
      expiryDate NVARCHAR(50),
      tenantId NVARCHAR(50)
    )`
  ];

  try {
    for (const query of queries) {
      await pool.request().query(query);
    }
    console.log('✅ Database tables checked/created');

    // MIGRATION: Add tenantId column to existing tables if missing
    const tablesToMigrate = ['Users', 'Books', 'Members', 'Borrows', 'Logs', 'License', 'Settings'];
    for (const tableName of tablesToMigrate) {
      const migrationQuery = `
        IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('${tableName}') AND name = 'tenantId')
        BEGIN
          ALTER TABLE ${tableName} ADD tenantId NVARCHAR(50);
        END
      `;
      await pool.request().query(migrationQuery);
    }

    // Ensure Users table has profilePic column
    await pool.request().query(`
      IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('Users') AND name = 'profilePic')
      BEGIN
        ALTER TABLE Users ADD profilePic NVARCHAR(MAX);
      END
    `);

    // Special migration for Settings Table Primary Key
    const settingsPkQuery = `
      IF EXISTS (SELECT * FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_NAME = 'Settings' AND CONSTRAINT_TYPE = 'PRIMARY KEY')
      BEGIN
        -- Check if PK is only on 'key'
        IF EXISTS (
          SELECT 1 FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE 
          WHERE TABLE_NAME = 'Settings' AND COLUMN_NAME = 'key' 
          AND CONSTRAINT_NAME = (SELECT CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_NAME = 'Settings' AND CONSTRAINT_TYPE = 'PRIMARY KEY')
          GROUP BY CONSTRAINT_NAME HAVING COUNT(*) = 1
        )
        BEGIN
          DECLARE @PKName NVARCHAR(200);
          SELECT @PKName = CONSTRAINT_NAME FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS WHERE TABLE_NAME = 'Settings' AND CONSTRAINT_TYPE = 'PRIMARY KEY';
          EXEC('ALTER TABLE Settings DROP CONSTRAINT ' + @PKName);
          ALTER TABLE Settings ALTER COLUMN tenantId NVARCHAR(50) NOT NULL;
          ALTER TABLE Settings ALTER COLUMN [key] NVARCHAR(100) NOT NULL;
          ALTER TABLE Settings ADD PRIMARY KEY (tenantId, [key]);
        END
      END
    `;
    await pool.request().query(settingsPkQuery);

    console.log('✅ Database migrations applied');

    // MIGRATION: Set default tenantId for existing null records
    for (const tableName of tablesToMigrate) {
      const updateNullsQuery = `UPDATE ${tableName} SET tenantId = 'T1' WHERE tenantId IS NULL`;
      await pool.request().query(updateNullsQuery);
    }
    console.log('✅ Default tenantId applied to existing records');

    // MIGRATION: Ensure distinct non-admin users have their own isolated tenantId
    await pool.request().query(`
      UPDATE Users SET tenantId = 'T_U_4rmkhnw' WHERE id = 'U_4rmkhnw' AND (tenantId = 'T1' OR tenantId IS NULL);
      UPDATE Members SET tenantId = 'T_U_4rmkhnw' WHERE id = 'M_3ttme8z' AND (tenantId = 'T1' OR tenantId IS NULL);
      UPDATE Users SET tenantId = 'T_U_3hzafl4' WHERE id = 'U_3hzafl4' AND (tenantId = 'T1' OR tenantId IS NULL);
    `);

    // Check and seed initial users individually to avoid duplicate key conflicts
    console.log('🌱 Checking and ensuring default users...');
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const nextMonth = new Date(now.setMonth(now.getMonth() + 1)).toISOString().split('T')[0];
    const nextYear = new Date(now.setFullYear(now.getFullYear() + 1)).toISOString().split('T')[0];

    const initialUsers = [
      { id: 'U1', name: 'Sistem Yöneticisi', email: 'admin@kutuphane.com', password: 'admin', role: 'Admin', licenseDuration: 'Sınırsız', licenseStartDate: today, licenseEndDate: '2036-01-01', panelTitle: 'LIBRA-PRO', panelSubtitle: 'Otomasyon Paneli', tenantId: 'T1' },
      { id: 'U2', name: 'Canan Görevli', email: 'canan@kutuphane.com', password: 'staff', role: 'Görevli', licenseDuration: '1 Aylık', licenseStartDate: today, licenseEndDate: nextMonth, panelTitle: 'LIBRA-PRO', panelSubtitle: 'Görevli Paneli', tenantId: 'T1' },
      { id: 'U3', name: 'Umut Müşteri', email: 'umut@kutuphane.com', password: 'customer', role: 'Müşteri', licenseDuration: '12 Aylık', licenseStartDate: today, licenseEndDate: nextYear, panelTitle: 'LIBRA-PRO', panelSubtitle: 'Müşteri Portalı', tenantId: 'T1' }
    ];

    for (const user of initialUsers) {
      await pool.request()
        .input('id', sql.NVarChar, user.id)
        .input('name', sql.NVarChar, user.name)
        .input('email', sql.NVarChar, user.email)
        .input('password', sql.NVarChar, user.password)
        .input('role', sql.NVarChar, user.role)
        .input('licenseDuration', sql.NVarChar, user.licenseDuration)
        .input('licenseStartDate', sql.NVarChar, user.licenseStartDate)
        .input('licenseEndDate', sql.NVarChar, user.licenseEndDate)
        .input('panelTitle', sql.NVarChar, user.panelTitle)
        .input('panelSubtitle', sql.NVarChar, user.panelSubtitle)
        .input('tenantId', sql.NVarChar, user.tenantId)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM Users WHERE id = @id OR LOWER(RTRIM(LTRIM(email))) = LOWER(RTRIM(LTRIM(@email))))
          BEGIN
            INSERT INTO Users (id, name, email, password, role, licenseDuration, licenseStartDate, licenseEndDate, panelTitle, panelSubtitle, tenantId)
            VALUES (@id, @name, @email, @password, @role, @licenseDuration, @licenseStartDate, @licenseEndDate, @panelTitle, @panelSubtitle, @tenantId)
            PRINT 'User seeded: ' + @email
          END
        `);
    }

    const initialBooks = [
      { id: 'B1', title: 'Nutuk', author: 'Mustafa Kemal Atatürk', isbn: '9789751601247', category: 'Tarih', publisher: 'Türk Tarih Kurumu', publishYear: 1927, totalStock: 5, availableStock: 4, shelf: 'A-1', addedDate: '2026-01-10', tenantId: 'T1' },
      { id: 'B2', title: 'Sineklerin Tanrısı', author: 'William Golding', isbn: '9789750719387', category: 'Roman', publisher: 'Can Yayınları', publishYear: 1954, totalStock: 3, availableStock: 2, shelf: 'B-3', addedDate: '2026-02-15', tenantId: 'T1' }
    ];
    for (const book of initialBooks) {
      await pool.request()
        .input('id', sql.NVarChar, book.id)
        .input('title', sql.NVarChar, book.title)
        .input('author', sql.NVarChar, book.author)
        .input('isbn', sql.NVarChar, book.isbn)
        .input('category', sql.NVarChar, book.category)
        .input('publisher', sql.NVarChar, book.publisher)
        .input('publishYear', sql.Int, book.publishYear)
        .input('totalStock', sql.Int, book.totalStock)
        .input('availableStock', sql.Int, book.availableStock)
        .input('shelf', sql.NVarChar, book.shelf)
        .input('addedDate', sql.NVarChar, book.addedDate)
        .input('tenantId', sql.NVarChar, book.tenantId)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM Books WHERE id = @id)
          BEGIN
            INSERT INTO Books (id, title, author, isbn, category, publisher, publishYear, totalStock, availableStock, shelf, addedDate, tenantId)
            VALUES (@id, @title, @author, @isbn, @category, @publisher, @publishYear, @totalStock, @availableStock, @shelf, @addedDate, @tenantId)
          END
        `);
    }

    console.log('✅ Seeding check completed');

    // Ensure initial settings exist
    const settingsCount = await pool.request().query("SELECT COUNT(*) as count FROM Settings WHERE tenantId = 'T1'");
    if (settingsCount.recordset[0].count === 0) {
      console.log('🌱 Seeding default settings...');
      await pool.request()
        .input('tenantId', sql.NVarChar, 'T1')
        .input('key', sql.NVarChar, 'dailyFineRate')
        .input('value', sql.NVarChar, '5.0')
        .query('INSERT INTO Settings (tenantId, [key], value) VALUES (@tenantId, @key, @value)');
    }
  } catch (err) {
    console.error('❌ Database initialization error:', err);
  }
}

// Login Route
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPassword = (password || '').trim();

  // If pool is not connected, use default admin check as fallback
  if (!pool) {
    if (cleanEmail === 'admin@kutuphane.com' && cleanPassword === 'admin') {
      return res.json({
        id: 'U1',
        name: 'Sistem Yöneticisi',
        email: 'admin@kutuphane.com',
        role: 'Admin',
        licenseDuration: 'Sınırsız',
        licenseStartDate: new Date().toISOString().split('T')[0],
        licenseEndDate: '2036-07-16',
        panelTitle: 'LIBRA-PRO',
        panelSubtitle: 'Otomasyon Paneli',
        tenantId: 'T1'
      });
    }
    return res.status(503).json({ error: 'Database not connected' });
  }

  try {
    const result = await pool.request()
      .input('email', sql.NVarChar, cleanEmail)
      .input('password', sql.NVarChar, cleanPassword)
      .query('SELECT * FROM Users WHERE LOWER(RTRIM(LTRIM(email))) = @email AND RTRIM(LTRIM(password)) = @password');
    
    if (result.recordset.length > 0) {
      const user = result.recordset[0];
      user.role = (user.role || '').trim();
      user.photo = user.photo || user.profilePic || null;
      res.json(user);
    } else {
      // Fallback check for admin
      if (cleanEmail === 'admin@kutuphane.com' && cleanPassword === 'admin') {
        // Auto-heal admin into DB if it was somehow removed
        try {
          await pool.request()
            .input('id', sql.NVarChar, 'U1')
            .input('name', sql.NVarChar, 'Sistem Yöneticisi')
            .input('email', sql.NVarChar, 'admin@kutuphane.com')
            .input('password', sql.NVarChar, 'admin')
            .input('role', sql.NVarChar, 'Admin')
            .input('licenseDuration', sql.NVarChar, 'Sınırsız')
            .input('licenseStartDate', sql.NVarChar, new Date().toISOString().split('T')[0])
            .input('licenseEndDate', sql.NVarChar, '2036-07-16')
            .input('panelTitle', sql.NVarChar, 'LIBRA-PRO')
            .input('panelSubtitle', sql.NVarChar, 'Otomasyon Paneli')
            .input('tenantId', sql.NVarChar, 'T1')
            .query('INSERT INTO Users (id, name, email, password, role, licenseDuration, licenseStartDate, licenseEndDate, panelTitle, panelSubtitle, tenantId) VALUES (@id, @name, @email, @password, @role, @licenseDuration, @licenseStartDate, @licenseEndDate, @panelTitle, @panelSubtitle, @tenantId)');
        } catch (_) {}
        const today = new Date().toISOString().split('T')[0];
        return res.json({
          id: 'U1',
          name: 'Sistem Yöneticisi',
          email: 'admin@kutuphane.com',
          role: 'Admin',
          licenseDuration: 'Sınırsız',
          licenseStartDate: today,
          licenseEndDate: '2036-07-16',
          panelTitle: 'LIBRA-PRO',
          panelSubtitle: 'Otomasyon Paneli',
          tenantId: 'T1'
        });
      }
      res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// API Routes
app.get('/api/data', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not connected' });
  const { tenantId, role, email } = req.query;
  if (!tenantId) return res.status(400).json({ error: 'tenantId is required' });

  try {
    const books = await pool.request().input('tid', sql.NVarChar, tenantId).query('SELECT * FROM Books WHERE tenantId = @tid');
    const members = await pool.request().input('tid', sql.NVarChar, tenantId).query('SELECT * FROM Members WHERE tenantId = @tid');
    const borrows = await pool.request().input('tid', sql.NVarChar, tenantId).query('SELECT * FROM Borrows WHERE tenantId = @tid');
    const logs = await pool.request().input('tid', sql.NVarChar, tenantId).query('SELECT * FROM Logs WHERE tenantId = @tid');
    const settings = await pool.request().input('tid', sql.NVarChar, tenantId).query('SELECT * FROM Settings WHERE tenantId = @tid');
    const license = await pool.request().input('tid', sql.NVarChar, tenantId).query('SELECT TOP 1 * FROM License WHERE tenantId = @tid');

    // Users isolation:
    // If Super Admin (admin@kutuphane.com or Admin role on T1), return ALL users across the entire system.
    // If regular user or tenant staff, return only users within their own tenantId.
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const isSuperAdmin = (cleanEmail === 'admin@kutuphane.com') || (role === 'Admin' && tenantId === 'T1');
    const users = isSuperAdmin
      ? await pool.request().query('SELECT * FROM Users')
      : await pool.request().input('tid', sql.NVarChar, tenantId).query('SELECT * FROM Users WHERE tenantId = @tid');

    const settingsObj: any = {};
    settings.recordset.forEach(row => {
      if (row.key === 'dailyFineRate') {
        settingsObj[row.key] = parseFloat(row.value) || 5.0;
      } else {
        settingsObj[row.key] = row.value;
      }
    });

    const userRecords = users.recordset.map((u: any) => ({
      ...u,
      role: (u.role || '').trim(),
      photo: u.photo || u.profilePic || null
    }));

    res.json({
      books: books.recordset,
      members: members.recordset,
      borrows: borrows.recordset,
      logs: logs.recordset,
      users: userRecords,
      settings: settingsObj,
      license: license.recordset[0] || null
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/sync', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not connected' });
  const { type, data, tenantId } = req.body;
  if (!tenantId) return res.status(400).json({ error: 'tenantId is required' });

  try {
    const request = pool.request().input('tid', sql.NVarChar, tenantId);
    if (type === 'books') {
      await request.query('DELETE FROM Books WHERE tenantId = @tid');
      for (const item of data) {
        await pool.request()
          .input('id', sql.NVarChar, item.id)
          .input('title', sql.NVarChar, item.title)
          .input('author', sql.NVarChar, item.author)
          .input('isbn', sql.NVarChar, item.isbn)
          .input('category', sql.NVarChar, item.category)
          .input('publisher', sql.NVarChar, item.publisher)
          .input('publishYear', sql.Int, item.publishYear)
          .input('totalStock', sql.Int, item.totalStock)
          .input('availableStock', sql.Int, item.availableStock)
          .input('shelf', sql.NVarChar, item.shelf)
          .input('addedDate', sql.NVarChar, item.addedDate)
          .input('barcode', sql.NVarChar, item.barcode || '')
          .input('tid', sql.NVarChar, tenantId)
          .query('INSERT INTO Books (id, title, author, isbn, category, publisher, publishYear, totalStock, availableStock, shelf, addedDate, barcode, tenantId) VALUES (@id, @title, @author, @isbn, @category, @publisher, @publishYear, @totalStock, @availableStock, @shelf, @addedDate, @barcode, @tid)');
      }
    } else if (type === 'members') {
      await request.query('DELETE FROM Members WHERE tenantId = @tid');
      for (const item of data) {
        await pool.request()
          .input('id', sql.NVarChar, item.id)
          .input('name', sql.NVarChar, item.name)
          .input('surname', sql.NVarChar, item.surname)
          .input('tcNo', sql.NVarChar, item.tcNo)
          .input('phone', sql.NVarChar, item.phone)
          .input('email', sql.NVarChar, item.email)
          .input('registrationDate', sql.NVarChar, item.registrationDate)
          .input('status', sql.NVarChar, item.status)
          .input('tid', sql.NVarChar, tenantId)
          .query('INSERT INTO Members (id, name, surname, tcNo, phone, email, registrationDate, status, tenantId) VALUES (@id, @name, @surname, @tcNo, @phone, @email, @registrationDate, @status, @tid)');
      }
    } else if (type === 'borrows') {
      await request.query('DELETE FROM Borrows WHERE tenantId = @tid');
      for (const item of data) {
        await pool.request()
          .input('id', sql.NVarChar, item.id)
          .input('bookId', sql.NVarChar, item.bookId)
          .input('bookTitle', sql.NVarChar, item.bookTitle)
          .input('memberId', sql.NVarChar, item.memberId)
          .input('memberName', sql.NVarChar, item.memberName)
          .input('borrowDate', sql.NVarChar, item.borrowDate)
          .input('dueDate', sql.NVarChar, item.dueDate)
          .input('returnDate', sql.NVarChar, item.returnDate)
          .input('status', sql.NVarChar, item.status)
          .input('fine', sql.Decimal(10, 2), item.fine)
          .input('tid', sql.NVarChar, tenantId)
          .query('INSERT INTO Borrows (id, bookId, bookTitle, memberId, memberName, borrowDate, dueDate, returnDate, status, fine, tenantId) VALUES (@id, @bookId, @bookTitle, @memberId, @memberName, @borrowDate, @dueDate, @returnDate, @status, @fine, @tid)');
      }
    } else if (type === 'users') {
      const incomingIds: string[] = (data || []).map((u: any) => u.id).filter(Boolean);
      
      for (const item of data) {
        const photoVal = item.photo || item.profilePic || null;
        // Prioritize item.tenantId so each user remains in their designated workspace
        const userTid = item.tenantId || tenantId || 'T1';
        await pool.request()
          .input('id', sql.NVarChar, item.id)
          .input('name', sql.NVarChar, item.name)
          .input('email', sql.NVarChar, item.email)
          .input('password', sql.NVarChar, item.password)
          .input('role', sql.NVarChar, item.role)
          .input('licenseDuration', sql.NVarChar, item.licenseDuration)
          .input('licenseStartDate', sql.NVarChar, item.licenseStartDate)
          .input('licenseEndDate', sql.NVarChar, item.licenseEndDate)
          .input('panelTitle', sql.NVarChar, item.panelTitle || 'LIBRA-PRO')
          .input('panelSubtitle', sql.NVarChar, item.panelSubtitle || 'Otomasyon Paneli')
          .input('profilePic', sql.NVarChar, photoVal)
          .input('themeColor', sql.NVarChar, item.themeColor || null)
          .input('tid', sql.NVarChar, userTid)
          .query(`
            IF EXISTS (SELECT 1 FROM Users WHERE id = @id)
            BEGIN
              UPDATE Users SET 
                name = @name, email = @email, password = @password, role = @role,
                licenseDuration = @licenseDuration, licenseStartDate = @licenseStartDate,
                licenseEndDate = @licenseEndDate, panelTitle = @panelTitle,
                panelSubtitle = @panelSubtitle, profilePic = @profilePic,
                themeColor = @themeColor, tenantId = @tid
              WHERE id = @id
            END
            ELSE
            BEGIN
              INSERT INTO Users (id, name, email, password, role, licenseDuration, licenseStartDate, licenseEndDate, panelTitle, panelSubtitle, profilePic, themeColor, tenantId)
              VALUES (@id, @name, @email, @password, @role, @licenseDuration, @licenseStartDate, @licenseEndDate, @panelTitle, @panelSubtitle, @profilePic, @themeColor, @tid)
            END
          `);
      }

      // Safe deletion of users not in incoming list, protecting admin
      if (incomingIds.length > 0) {
        const delReq = pool.request();
        const placeholders: string[] = [];
        incomingIds.forEach((id, idx) => {
          const p = `uid_${idx}`;
          delReq.input(p, sql.NVarChar, id);
          placeholders.push(`@${p}`);
        });

        const isSuperAdmin = (tenantId === 'T1');
        const deleteQuery = isSuperAdmin
          ? `DELETE FROM Users WHERE id NOT IN (${placeholders.join(',')}) AND LOWER(RTRIM(LTRIM(email))) != 'admin@kutuphane.com'`
          : `DELETE FROM Users WHERE tenantId = @tid AND id NOT IN (${placeholders.join(',')}) AND LOWER(RTRIM(LTRIM(email))) != 'admin@kutuphane.com'`;

        if (!isSuperAdmin) {
          delReq.input('tid', sql.NVarChar, tenantId);
        }

        await delReq.query(deleteQuery);
      }
    } else if (type === 'logs') {
      await request.query('DELETE FROM Logs WHERE tenantId = @tid');
      for (const item of data) {
        await pool.request()
          .input('id', sql.NVarChar, item.id)
          .input('timestamp', sql.NVarChar, item.timestamp)
          .input('action', sql.NVarChar, item.action)
          .input('user', sql.NVarChar, item.user)
          .input('details', sql.NVarChar, item.details)
          .input('tid', sql.NVarChar, tenantId)
          .query('INSERT INTO Logs (id, timestamp, action, [user], details, tenantId) VALUES (@id, @timestamp, @action, @user, @details, @tid)');
      }
    } else if (type === 'settings') {
      await request.query('DELETE FROM Settings WHERE tenantId = @tid');
      for (const [key, value] of Object.entries(data)) {
        await pool.request()
          .input('key', sql.NVarChar, key)
          .input('value', sql.NVarChar, String(value))
          .input('tid', sql.NVarChar, tenantId)
          .query('INSERT INTO Settings (tenantId, [key], value) VALUES (@tid, @key, @value)');
      }
    } else if (type === 'license') {
      await request.query('DELETE FROM License WHERE tenantId = @tid');
      if (data) {
        await pool.request()
          .input('key', sql.NVarChar, data.key)
          .input('type', sql.NVarChar, data.type)
          .input('ownerName', sql.NVarChar, data.ownerName)
          .input('activationDate', sql.NVarChar, data.activationDate)
          .input('expiryDate', sql.NVarChar, data.expiryDate)
          .input('tid', sql.NVarChar, tenantId)
          .query('INSERT INTO License ([key], type, ownerName, activationDate, expiryDate, tenantId) VALUES (@key, @type, @ownerName, @activationDate, @expiryDate, @tid)');
      }
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not connected' });
  const { id } = req.params;
  const user = req.body;
  const photoVal = user.photo || user.profilePic || null;
  try {
    await pool.request()
      .input('id', sql.NVarChar, id)
      .input('name', sql.NVarChar, user.name)
      .input('email', sql.NVarChar, user.email)
      .input('password', sql.NVarChar, user.password)
      .input('role', sql.NVarChar, user.role)
      .input('licenseDuration', sql.NVarChar, user.licenseDuration)
      .input('licenseStartDate', sql.NVarChar, user.licenseStartDate)
      .input('licenseEndDate', sql.NVarChar, user.licenseEndDate)
      .input('panelTitle', sql.NVarChar, user.panelTitle || 'LIBRA-PRO')
      .input('panelSubtitle', sql.NVarChar, user.panelSubtitle || 'Otomasyon Paneli')
      .input('profilePic', sql.NVarChar, photoVal)
      .input('themeColor', sql.NVarChar, user.themeColor || null)
      .input('tenantId', sql.NVarChar, user.tenantId || null)
      .query(`UPDATE Users SET 
        name = @name, email = @email, password = @password, role = @role,
        licenseDuration = @licenseDuration, licenseStartDate = @licenseStartDate,
        licenseEndDate = @licenseEndDate, panelTitle = @panelTitle,
        panelSubtitle = @panelSubtitle, profilePic = @profilePic,
        themeColor = @themeColor, tenantId = @tenantId
        WHERE id = @id`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Vite Integration
async function setupVite() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    console.log(`📂 Serving static files from: ${distPath}`);
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      // Don't serve index.html for API routes that didn't match
      if (req.url.startsWith('/api/')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }
}

let server: any;

async function startServer() {
  try {
    await connectDB();
    await setupVite();
    
    server = app.listen(Number(port), '0.0.0.0', () => {
      console.log(`🚀 Server running at http://0.0.0.0:${port}`);
      console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (err) {
    console.error('💥 Failed to start server:', err);
    process.exit(1);
  }
}

startServer();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
      if (pool) {
        pool.close().then(() => {
          console.log('Database pool closed');
          process.exit(0);
        });
      } else {
        process.exit(0);
      }
    });
  } else {
    process.exit(0);
  }
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  if (server) {
    server.close(() => {
      console.log('HTTP server closed');
      if (pool) {
        pool.close().then(() => {
          console.log('Database pool closed');
          process.exit(0);
        });
      } else {
        process.exit(0);
      }
    });
  } else {
    process.exit(0);
  }
});

