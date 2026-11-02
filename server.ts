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
const port = process.env.PORT || 3000;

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
      profilePic NVARCHAR(MAX),
      themeColor NVARCHAR(50)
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
      barcode NVARCHAR(100)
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
      status NVARCHAR(50)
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
      fine DECIMAL(10, 2)
    )`,
    // Logs Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Logs' AND xtype='U')
    CREATE TABLE Logs (
      id NVARCHAR(50) PRIMARY KEY,
      timestamp NVARCHAR(50),
      action NVARCHAR(100),
      [user] NVARCHAR(100),
      details NVARCHAR(MAX)
    )`,
    // Settings Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='Settings' AND xtype='U')
    CREATE TABLE Settings (
      [key] NVARCHAR(100) PRIMARY KEY,
      value NVARCHAR(MAX)
    )`,
    // License Table
    `IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='License' AND xtype='U')
    CREATE TABLE License (
      [key] NVARCHAR(100) PRIMARY KEY,
      type NVARCHAR(50),
      ownerName NVARCHAR(200),
      activationDate NVARCHAR(50),
      expiryDate NVARCHAR(50)
    )`
  ];

  try {
    for (const query of queries) {
      await pool.request().query(query);
    }
    console.log('✅ Database tables checked/created');

    // Check if seeding is needed
    const userCount = await pool.request().query('SELECT COUNT(*) as count FROM Users');
    if (userCount.recordset[0].count === 0) {
      console.log('🌱 Seeding database with initial data...');
      const initialUsers = [
        { id: 'U1', name: 'Sistem Yöneticisi', email: 'admin@kutuphane.com', password: 'admin', role: 'Admin', licenseDuration: 'Sınırsız', licenseStartDate: '2026-01-01', licenseEndDate: '2036-01-01', panelTitle: 'LIBRA-PRO', panelSubtitle: 'Otomasyon Paneli' },
        { id: 'U2', name: 'Canan Görevli', email: 'canan@kutuphane.com', password: 'staff', role: 'Görevli', licenseDuration: '3 Aylık', licenseStartDate: '2026-05-16', licenseEndDate: '2026-08-16', panelTitle: 'LIBRA-PRO', panelSubtitle: 'Görevli Paneli' },
        { id: 'U3', name: 'Umut Müşteri', email: 'umut@kutuphane.com', password: 'customer', role: 'Müşteri', licenseDuration: '12 Aylık', licenseStartDate: '2026-01-16', licenseEndDate: '2027-01-16', panelTitle: 'LIBRA-PRO', panelSubtitle: 'Müşteri Portalı' }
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
          .query('INSERT INTO Users (id, name, email, password, role, licenseDuration, licenseStartDate, licenseEndDate, panelTitle, panelSubtitle) VALUES (@id, @name, @email, @password, @role, @licenseDuration, @licenseStartDate, @licenseEndDate, @panelTitle, @panelSubtitle)');
      }
      
      const initialBooks = [
        { id: 'B1', title: 'Nutuk', author: 'Mustafa Kemal Atatürk', isbn: '9789751601247', category: 'Tarih', publisher: 'Türk Tarih Kurumu', publishYear: 1927, totalStock: 5, availableStock: 4, shelf: 'A-1', addedDate: '2026-01-10' },
        { id: 'B2', title: 'Sineklerin Tanrısı', author: 'William Golding', isbn: '9789750719387', category: 'Roman', publisher: 'Can Yayınları', publishYear: 1954, totalStock: 3, availableStock: 2, shelf: 'B-3', addedDate: '2026-02-15' }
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
          .query('INSERT INTO Books (id, title, author, isbn, category, publisher, publishYear, totalStock, availableStock, shelf, addedDate) VALUES (@id, @title, @author, @isbn, @category, @publisher, @publishYear, @totalStock, @availableStock, @shelf, @addedDate)');
      }

      console.log('✅ Seeding completed');
    }
  } catch (err) {
    console.error('❌ Database initialization error:', err);
  }
}

// API Routes
app.get('/api/data', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not connected' });
  try {
    const books = await pool.request().query('SELECT * FROM Books');
    const members = await pool.request().query('SELECT * FROM Members');
    const borrows = await pool.request().query('SELECT * FROM Borrows');
    const logs = await pool.request().query('SELECT * FROM Logs');
    const users = await pool.request().query('SELECT * FROM Users');
    const settings = await pool.request().query('SELECT * FROM Settings');
    const license = await pool.request().query('SELECT TOP 1 * FROM License');

    const settingsObj: any = {};
    settings.recordset.forEach(row => {
      settingsObj[row.key] = row.value;
    });

    res.json({
      books: books.recordset,
      members: members.recordset,
      borrows: borrows.recordset,
      logs: logs.recordset,
      users: users.recordset,
      settings: settingsObj,
      license: license.recordset[0] || null
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

app.post('/api/sync', async (req, res) => {
  if (!pool) return res.status(503).json({ error: 'Database not connected' });
  const { type, data } = req.body;
  try {
    const request = pool.request();
    if (type === 'books') {
      await request.query('DELETE FROM Books');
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
          .query('INSERT INTO Books (id, title, author, isbn, category, publisher, publishYear, totalStock, availableStock, shelf, addedDate, barcode) VALUES (@id, @title, @author, @isbn, @category, @publisher, @publishYear, @totalStock, @availableStock, @shelf, @addedDate, @barcode)');
      }
    } else if (type === 'members') {
      await request.query('DELETE FROM Members');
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
          .query('INSERT INTO Members (id, name, surname, tcNo, phone, email, registrationDate, status) VALUES (@id, @name, @surname, @tcNo, @phone, @email, @registrationDate, @status)');
      }
    } else if (type === 'borrows') {
      await request.query('DELETE FROM Borrows');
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
          .query('INSERT INTO Borrows (id, bookId, bookTitle, memberId, memberName, borrowDate, dueDate, returnDate, status, fine) VALUES (@id, @bookId, @bookTitle, @memberId, @memberName, @borrowDate, @dueDate, @returnDate, @status, @fine)');
      }
    } else if (type === 'users') {
      await request.query('DELETE FROM Users');
      for (const item of data) {
        await pool.request()
          .input('id', sql.NVarChar, item.id)
          .input('name', sql.NVarChar, item.name)
          .input('email', sql.NVarChar, item.email)
          .input('password', sql.NVarChar, item.password)
          .input('role', sql.NVarChar, item.role)
          .input('licenseDuration', sql.NVarChar, item.licenseDuration)
          .input('licenseStartDate', sql.NVarChar, item.licenseStartDate)
          .input('licenseEndDate', sql.NVarChar, item.licenseEndDate)
          .input('panelTitle', sql.NVarChar, item.panelTitle)
          .input('panelSubtitle', sql.NVarChar, item.panelSubtitle)
          .input('profilePic', sql.NVarChar, item.profilePic || null)
          .input('themeColor', sql.NVarChar, item.themeColor || null)
          .query('INSERT INTO Users (id, name, email, password, role, licenseDuration, licenseStartDate, licenseEndDate, panelTitle, panelSubtitle, profilePic, themeColor) VALUES (@id, @name, @email, @password, @role, @licenseDuration, @licenseStartDate, @licenseEndDate, @panelTitle, @panelSubtitle, @profilePic, @themeColor)');
      }
    } else if (type === 'logs') {
      await request.query('DELETE FROM Logs');
      for (const item of data) {
        await pool.request()
          .input('id', sql.NVarChar, item.id)
          .input('timestamp', sql.NVarChar, item.timestamp)
          .input('action', sql.NVarChar, item.action)
          .input('user', sql.NVarChar, item.user)
          .input('details', sql.NVarChar, item.details)
          .query('INSERT INTO Logs (id, timestamp, action, [user], details) VALUES (@id, @timestamp, @action, @user, @details)');
      }
    } else if (type === 'settings') {
      await request.query('DELETE FROM Settings');
      for (const [key, value] of Object.entries(data)) {
        await pool.request()
          .input('key', sql.NVarChar, key)
          .input('value', sql.NVarChar, String(value))
          .query('INSERT INTO Settings ([key], value) VALUES (@key, @value)');
      }
    } else if (type === 'license') {
      await request.query('DELETE FROM License');
      if (data) {
        await pool.request()
          .input('key', sql.NVarChar, data.key)
          .input('type', sql.NVarChar, data.type)
          .input('ownerName', sql.NVarChar, data.ownerName)
          .input('activationDate', sql.NVarChar, data.activationDate)
          .input('expiryDate', sql.NVarChar, data.expiryDate)
          .query('INSERT INTO License ([key], type, ownerName, activationDate, expiryDate) VALUES (@key, @type, @ownerName, @activationDate, @expiryDate)');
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
      .input('panelTitle', sql.NVarChar, user.panelTitle)
      .input('panelSubtitle', sql.NVarChar, user.panelSubtitle)
      .input('profilePic', sql.NVarChar, user.profilePic || null)
      .input('themeColor', sql.NVarChar, user.themeColor || null)
      .query(`UPDATE Users SET 
        name = @name, email = @email, password = @password, role = @role,
        licenseDuration = @licenseDuration, licenseStartDate = @licenseStartDate,
        licenseEndDate = @licenseEndDate, panelTitle = @panelTitle,
        panelSubtitle = @panelSubtitle, profilePic = @profilePic,
        themeColor = @themeColor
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

async function startServer() {
  try {
    await connectDB();
    await setupVite();
    
    app.listen(port, '0.0.0.0', () => {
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
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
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
});

