import path from 'path';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Database path
const dbPath = path.join(process.cwd(), 'data', 'crime_lens.db');
const db = new Database(dbPath);

async function runMigrations() {
  try {
    console.log('🚀 Running database migrations...');

    // Enable foreign keys
    db.pragma('foreign_keys = ON');

    // Create migrations table if it doesn't exist
    db.exec(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Check if migration has already been run
    const migrationName = 'initial_schema';
    const migrationCheck = db.prepare('SELECT id FROM _migrations WHERE name = ?').get(migrationName);

    if (migrationCheck) {
      console.log('✅ Database already up to date');
      return;
    }

    // Begin transaction for all schema changes
    db.transaction(() => {
      console.log('📝 Creating database schema...');

      // Create Department table
      db.exec(`
        CREATE TABLE IF NOT EXISTS Department (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          description TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now')),
          updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);

      // Create User table with department reference
      db.exec(`
        CREATE TABLE IF NOT EXISTS User (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'USER' CHECK (
            role IN (
              'ADMIN',
              'MODERATOR', 
              'USER',
              'DEPARTMENT',
              'DEPARTMENT_HEAD',
              'DEPARTMENT_STAFF',
              'MUNICIPALITY_HEAD'
            )
          ),
          departmentId INTEGER,
          isActive BOOLEAN DEFAULT 1,
          lastLoginAt TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now')),
          updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (departmentId) REFERENCES Department(id) ON DELETE SET NULL
        )
      `);

      // Create ReportType table
      db.exec(`
        CREATE TABLE IF NOT EXISTS ReportType (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          description TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now')),
          updatedAt TEXT NOT NULL DEFAULT (datetime('now'))
        )
      `);

      // Create Report table
      db.exec(`
        CREATE TABLE IF NOT EXISTS Report (
          id TEXT PRIMARY KEY,
          reportId TEXT NOT NULL UNIQUE,
          type TEXT NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          specificType TEXT NOT NULL,
          location TEXT,
          latitude REAL,
          longitude REAL,
          image TEXT,
          status TEXT NOT NULL DEFAULT 'PENDING' 
            CHECK (status IN ('PENDING', 'IN_PROGRESS', 'RESOLVED', 'DISMISSED')),
          isAnonymous INTEGER NOT NULL DEFAULT 1,
          reporterName TEXT,
          reporterEmail TEXT,
          reporterPhone TEXT,
          reporterUserId INTEGER,
          assignedTo INTEGER,
          departmentId INTEGER,
          departmentName TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now')),
          updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (reporterUserId) REFERENCES User(id) ON DELETE SET NULL,
          FOREIGN KEY (assignedTo) REFERENCES User(id) ON DELETE SET NULL,
          FOREIGN KEY (departmentId) REFERENCES Department(id) ON DELETE SET NULL
        )
      `);

      // Create ReportAssignment table for staff assignments
      db.exec(`
        CREATE TABLE IF NOT EXISTS ReportAssignment (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          reportId TEXT NOT NULL,
          userId INTEGER NOT NULL,
          assignedAt TEXT NOT NULL DEFAULT (datetime('now')),
          assignedBy INTEGER,
          FOREIGN KEY (reportId) REFERENCES Report(reportId) ON DELETE CASCADE,
          FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE,
          FOREIGN KEY (assignedBy) REFERENCES User(id) ON DELETE SET NULL,
          UNIQUE(reportId, userId)
        )
      `);

      // Create Feedback table
      db.exec(`
        CREATE TABLE IF NOT EXISTS Feedback (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          reportId TEXT NOT NULL,
          userId INTEGER,
          rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
          comment TEXT,
          createdAt TEXT NOT NULL DEFAULT (datetime('now')),
          updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (reportId) REFERENCES Report(reportId) ON DELETE CASCADE,
          FOREIGN KEY (userId) REFERENCES User(id) ON DELETE SET NULL
        )
      `);

      // Create indexes for better query performance
      console.log('📊 Creating database indexes...');
      db.exec('CREATE INDEX IF NOT EXISTS idx_report_status ON Report(status)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_report_reporter ON Report(reporterUserId)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_report_assigned ON Report(assignedTo)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_report_department ON Report(departmentId)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_report_created_at ON Report(createdAt)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_user_email ON User(email)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_user_role ON User(role)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_assignment_report ON ReportAssignment(reportId)');
      db.exec('CREATE INDEX IF NOT EXISTS idx_assignment_user ON ReportAssignment(userId)');

      // Record the migration
      db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(migrationName);

      console.log('✅ Database schema created successfully!');
    })();

  } catch (error) {
    console.error('❌ Error running migrations:', error);
    process.exit(1);
  } finally {
    db.close();
  }
}

// Run the migrations
runMigrations();
