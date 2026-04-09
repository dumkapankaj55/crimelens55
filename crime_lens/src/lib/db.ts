import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

// Ensure data directory exists
const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Open or create the SQLite database
const dbPath = path.join(dataDir, "crime_lens.db");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Initialize schema if not exists
const init = db.transaction(() => {
  // Create Department table
  db.prepare(`
    CREATE TABLE IF NOT EXISTS Department (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `).run();

  // Create User table if not exists
  db.prepare(`
    CREATE TABLE IF NOT EXISTS User (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER' CHECK (role IN ('ADMIN','MODERATOR','USER','DEPARTMENT','DEPARTMENT_HEAD','DEPARTMENT_STAFF')),
      departmentId INTEGER,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      lastLoginAt TEXT,
      FOREIGN KEY (departmentId) REFERENCES Department(id) ON DELETE SET NULL
    );
  `).run();

  // Create Report table if not exists
  db.prepare(`
    CREATE TABLE IF NOT EXISTS Report (
      id TEXT PRIMARY KEY,
      reportId TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL CHECK (type IN ('EMERGENCY','NON_EMERGENCY')),
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      specificType TEXT NOT NULL,
      location TEXT,
      latitude REAL,
      longitude REAL,
      image TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','IN_PROGRESS','RESOLVED','DISMISSED')),
      isAnonymous INTEGER NOT NULL DEFAULT 1,
      reporterName TEXT,
      reporterEmail TEXT,
      reporterPhone TEXT,
      reporterUserId INTEGER,
      departmentId INTEGER,
      departmentName TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (reporterUserId) REFERENCES User(id),
      FOREIGN KEY (departmentId) REFERENCES Department(id) ON DELETE SET NULL
    );
  `).run();

  // Create ReportAssignment table if not exists
  db.prepare(`
    CREATE TABLE IF NOT EXISTS ReportAssignment (
      reportId TEXT NOT NULL,
      userId INTEGER NOT NULL,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (reportId, userId),
      FOREIGN KEY (reportId) REFERENCES Report(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES User(id) ON DELETE CASCADE
    );
  `).run();

  // Create Feedback table if not exists
  db.prepare(`
    CREATE TABLE IF NOT EXISTS Feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reportId TEXT NOT NULL,
      userId INTEGER,
      comment TEXT NOT NULL,
      sentimentScore REAL,
      sentimentLabel TEXT,
      isPublic INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updatedAt TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (reportId) REFERENCES Report(id) ON DELETE CASCADE,
      FOREIGN KEY (userId) REFERENCES User(id) ON DELETE SET NULL
    );
  `).run();

  // Create indexes
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_report_reportId ON Report(reportId);`).run();
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_report_reporterUserId ON Report(reporterUserId);`).run();
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_feedback_reportId ON Feedback(reportId);`).run();
  db.prepare(`CREATE INDEX IF NOT EXISTS idx_feedback_userId ON Feedback(userId);`).run();
});

// Initialize the database
init();

const ensureColumn = (table: string, column: string, definition: string) => {
  const info = db.prepare(`PRAGMA table_info(${table})`).all();
  if (!info.some((col: any) => col.name === column)) {
    db.prepare(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`).run();
  }
};

ensureColumn("Report", "departmentId", "INTEGER");
ensureColumn("Report", "departmentName", "TEXT");

// Helpers to map booleans
const toBool = (n: any) => (n === 1 || n === true ? true : false);
const fromBool = (b: any) => (b ? 1 : 0);

export type Role = "ADMIN" | "MODERATOR" | "USER" | "DEPARTMENT" | "DEPARTMENT_HEAD" | "DEPARTMENT_STAFF";
export type ReportStatus = "PENDING" | "IN_PROGRESS" | "RESOLVED" | "DISMISSED";
export type ReportType = "EMERGENCY" | "NON_EMERGENCY";
export type SentimentLabel = 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' | null;

export interface User {
  id: number;
  email: string;
  name: string;
  password: string;
  role: Role;
  departmentId?: number | null;
}

export interface ReportRow {
  id: string;
  reportId: string;
  type: ReportType;
  title: string;
  description: string;
  specificType: string;
  location?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  image?: string | null;
  status: ReportStatus;
  isAnonymous: number; // 0/1 in DB
  reporterName?: string | null;
  reporterEmail?: string | null;
  reporterPhone?: string | null;
  reporterUserId?: number | null;
  departmentId?: number | null;
  departmentName?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: number;
  name: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssignmentUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Feedback {
  id: number;
  reportId: string;
  userId?: number | null;
  comment: string;
  sentimentScore?: number | null;
  sentimentLabel?: SentimentLabel;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  userName?: string;
}

// Database operations
const dbOperations = {
  // Users
  getUserByEmail(email: string): User | undefined {
    const row = db.prepare(`SELECT * FROM User WHERE email = ?`).get(email) as User | undefined;
    return row;
  },

  createUser(data: { email: string; name: string; password: string; role?: Role }): User {
    const role = data.role ?? "USER";
    const stmt = db.prepare(`INSERT INTO User (email, name, password, role) VALUES (?, ?, ?, ?)`);
    const info = stmt.run(data.email, data.name, data.password, role);
    const user = db.prepare(`SELECT * FROM User WHERE id = ?`).get(info.lastInsertRowid) as User;
    return user;
  },

  // Departments
  getDepartmentByName(name: string): Department | undefined {
    return db.prepare(`SELECT * FROM Department WHERE name = ?`).get(name) as Department | undefined;
  },

  getDepartmentById(id: number): Department | undefined {
    return db.prepare(`SELECT * FROM Department WHERE id = ?`).get(id) as Department | undefined;
  },

  listUsersByDepartment(departmentId: number, roles?: Role[]): User[] {
    const params: any[] = [departmentId];
    let query = `SELECT * FROM User WHERE departmentId = ?`;
    if (roles && roles.length) {
      query += ` AND role IN (${roles.map(() => '?').join(',')})`;
      params.push(...roles);
    }
    query += ' ORDER BY role DESC, name ASC';
    return db.prepare(query).all(...params) as User[];
  },

  listDepartmentStaff(departmentId: number): User[] {
    return this.listUsersByDepartment(departmentId, ['DEPARTMENT_HEAD', 'DEPARTMENT_STAFF']);
  },

  listDepartments(): Department[] {
    const allDepartments = db.prepare(`SELECT * FROM Department`).all() as Department[];

    // Define the exact order from the AI prompts
    const departmentOrder = [
      'Roads & Public Works (PWD)',
      'Police',
      'Traffic Police',
      'Fire Department',
      'Medical/Health Department',
      'Disaster Management',
      'Municipal Corporation',
      'Electricity Department',
      'Water Supply & Sewage',
      'Animal Control',
      'Women & Child Safety Cell',
      'Cyber Crime Cell',
      'Environmental & Pollution Control',
      'Local Administration / District Office',
      'Emergency Response Control Room',
      'Other'
    ];

    // Sort departments according to the defined order
    const orderedDepartments = allDepartments.sort((a, b) => {
      const aIndex = departmentOrder.indexOf(a.name);
      const bIndex = departmentOrder.indexOf(b.name);

      // If both are in the order list, sort by their index
      if (aIndex !== -1 && bIndex !== -1) {
        return aIndex - bIndex;
      }

      // If only one is in the order list, put it first
      if (aIndex !== -1) return -1;
      if (bIndex !== -1) return 1;

      // If neither is in the order list, sort alphabetically
      return a.name.localeCompare(b.name);
    });

    return orderedDepartments;
  },

  // Reports
  createReport(data: Omit<ReportRow, "createdAt" | "updatedAt" | "isAnonymous"> & { isAnonymous?: boolean }): ReportRow {
    // Validate optional FK to avoid FOREIGN KEY constraint failures
    let reporterUserId: number | null = (data as any).reporterUserId ?? null;
    if (reporterUserId != null && reporterUserId !== undefined) {
      const exists = db
        .prepare(`SELECT 1 FROM User WHERE id = ?`)
        .get(Number(reporterUserId));
      if (!exists) {
        reporterUserId = null;
      } else {
        reporterUserId = Number(reporterUserId);
      }
    }

    const stmt = db.prepare(`
      INSERT INTO Report (
        id, reportId, type, title, description, specificType, location, latitude, longitude, image,
        status, isAnonymous, reporterName, reporterEmail, reporterPhone, reporterUserId,
        departmentId, departmentName, createdAt, updatedAt
      ) VALUES (
        @id, @reportId, @type, @title, @description, @specificType, @location, @latitude, @longitude, @image,
        @status, @isAnonymous, @reporterName, @reporterEmail, @reporterPhone, @reporterUserId,
        @departmentId, @departmentName,
        datetime('now', 'localtime'), datetime('now', 'localtime')
      )
    `);

    stmt.run({
      ...data,
      reporterUserId,
      isAnonymous: fromBool((data as any).isAnonymous ?? true),
    });

    const row = db.prepare(`SELECT * FROM Report WHERE reportId = ?`).get(data.reportId) as ReportRow;
    return row;
  },

  listReports(where: any = {}): Array<Omit<ReportRow, "isAnonymous"> & { isAnonymous: boolean }> {
    const conditions: string[] = [];
    const params: any[] = [];

    // Handle direct field matches (status, type, reporterEmail, etc.)
    const directFields = [
      'status', 'type', 'specificType', 'reporterEmail', 'reporterName',
      'isAnonymous', 'reportId', 'id', 'reporterId', 'departmentId', 'departmentName', 'reporterUserId'
    ];

    for (const field of directFields) {
      if (where[field] !== undefined) {
        conditions.push(`${field} = ?`);
        params.push(where[field]);
      }
    }

    // Special handling for reporterUserId to support OR condition with email
    if (where.reporterUserId !== undefined && where.reporterUserEmail !== undefined) {
      // Support both user ID and email for finding user's reports
      conditions.push(`(reporterUserId = ? OR reporterEmail = ?)`);
      params.push(where.reporterUserId, where.reporterUserEmail);
    } else if (where.reporterUserId !== undefined) {
      conditions.push(`reporterUserId = ?`);
      params.push(where.reporterUserId);
    }

    // Add additional conditions if needed
    if (where.search) {
      conditions.push(`(title LIKE ? OR description LIKE ? OR location LIKE ?)`);
      const searchTerm = `%${where.search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderBy = where.orderBy || 'createdAt';
    const orderDirection = where.orderDirection === 'asc' ? 'ASC' : 'DESC';

    const query = `
      SELECT * FROM Report 
      ${whereSql} 
      ORDER BY datetime(${orderBy}) ${orderDirection}
      ${where.limit ? `LIMIT ${parseInt(where.limit)}` : ''}
      ${where.offset ? `OFFSET ${parseInt(where.offset)}` : ''}
    `;

    const rows = db.prepare(query).all(...params) as ReportRow[];
    return rows.map((r) => ({ ...r, isAnonymous: toBool(r.isAnonymous) }));
  },

  getReportByReportId(reportId: string): (Omit<ReportRow, "isAnonymous"> & { isAnonymous: boolean }) | undefined {
    const row = db.prepare(`SELECT * FROM Report WHERE reportId = ?`).get(reportId) as ReportRow | undefined;
    return row ? { ...row, isAnonymous: toBool(row.isAnonymous) } : undefined;
  },

  updateReportStatusById(id: string, status: ReportStatus) {
    const stmt = db.prepare(`
      UPDATE Report SET status = ?, updatedAt = datetime('now', 'localtime') WHERE id = ?
    `);
    const info = stmt.run(status, id);
    if (info.changes === 0) return undefined;
    return db.prepare(`SELECT * FROM Report WHERE id = ?`).get(id) as ReportRow;
  },

  getReportById(id: string): (Omit<ReportRow, "isAnonymous"> & { isAnonymous: boolean }) | undefined {
    const row = db.prepare(`SELECT * FROM Report WHERE id = ?`).get(id) as ReportRow | undefined;
    return row ? { ...row, isAnonymous: toBool(row.isAnonymous) } : undefined;
  },

  listReportAssignments(reportId: string): AssignmentUser[] {
    const reportRow = db.prepare(`SELECT id FROM Report WHERE reportId = ?`).get(reportId) as { id: string } | undefined;
    if (!reportRow) return [];
    return db.prepare(`
      SELECT u.id, u.name, u.email, u.role
      FROM ReportAssignment ra
      JOIN User u ON ra.userId = u.id
      WHERE ra.reportId = ?
      ORDER BY u.role DESC, u.name ASC
    `).all(reportRow.id) as AssignmentUser[];
  },

  listReportsByAssignee(userId: number, filters?: { status?: ReportStatus; type?: ReportType }) {
    const conditions = ['ra.userId = ?'];
    const params: any[] = [userId];

    if (filters?.status) {
      conditions.push('r.status = ?');
      params.push(filters.status);
    }

    if (filters?.type) {
      conditions.push('r.type = ?');
      params.push(filters.type);
    }

    const rows = db.prepare(
      `SELECT r.*
       FROM ReportAssignment ra
       JOIN Report r ON ra.reportId = r.id
       WHERE ${conditions.join(' AND ')}
       ORDER BY datetime(r.createdAt) DESC`
    ).all(...params) as ReportRow[];

    return rows.map((r) => ({ ...r, isAnonymous: toBool(r.isAnonymous) }));
  },

  setReportAssignments(reportId: string, userIds: number[]) {
    const reportRow = db.prepare(`SELECT id FROM Report WHERE reportId = ?`).get(reportId) as { id: string } | undefined;
    if (!reportRow) {
      throw new Error('Report not found');
    }
    const tx = db.transaction((ids: number[]) => {
      db.prepare(`DELETE FROM ReportAssignment WHERE reportId = ?`).run(reportRow.id);
      if (!ids.length) return;
      const insert = db.prepare(`INSERT INTO ReportAssignment (reportId, userId) VALUES (?, ?)`);
      ids.forEach((userId) => insert.run(reportRow.id, userId));
    });
    tx(userIds);
  },

  updateReportStatusByReportId(reportId: string, status: ReportStatus) {
    db.prepare("UPDATE Report SET status = ?, updatedAt = datetime('now', 'localtime') WHERE reportId = ?").run(status, reportId);
  },

  deleteReport(reportId: string) {
    const stmt = db.prepare("DELETE FROM Report WHERE reportId = ?");
    const result = stmt.run(reportId);
    return result.changes > 0;
  },

  // Feedback
  createFeedback(data: Omit<Feedback, 'id' | 'createdAt' | 'updatedAt' | 'sentimentScore' | 'sentimentLabel'>): Feedback {
    const reportRow = db.prepare(`SELECT id FROM Report WHERE id = ? OR reportId = ?`).get(data.reportId, data.reportId) as { id: string } | undefined;
    if (!reportRow?.id) {
      throw new Error('Invalid report reference');
    }
    const stmt = db.prepare(
      `INSERT INTO Feedback (reportId, userId, comment, isPublic)
       VALUES (?, ?, ?, ?)`
    );
    const result = stmt.run(
      reportRow.id,
      data.userId || null,
      data.comment,
      data.isPublic ? 1 : 0
    );

    return this.getFeedbackById(result.lastInsertRowid as number)!;
  },

  getFeedbackById(id: number): Feedback | undefined {
    const feedback = db.prepare(
      `SELECT f.*, u.name as userName 
       FROM Feedback f
       LEFT JOIN User u ON f.userId = u.id
       WHERE f.id = ?`
    ).get(id) as (Omit<Feedback, 'isPublic'> & { isPublic: number, userName?: string }) | undefined;

    if (!feedback) return undefined;

    return {
      ...feedback,
      isPublic: Boolean(feedback.isPublic)
    };
  },

  getFeedbacksByReportId(reportId: string, includePrivate: boolean = false, currentUserId?: number): Feedback[] {
    let query = `
      SELECT f.*, u.name as userName 
      FROM Feedback f
      LEFT JOIN User u ON f.userId = u.id
      WHERE f.reportId = ?
    `;

    const params: (string | number)[] = [reportId];

    if (!includePrivate) {
      query += " AND (f.isPublic = 1";
      if (currentUserId) {
        query += " OR f.userId = ?";
        params.push(currentUserId);
      }
      query += ")";
    }

    query += " ORDER BY f.createdAt DESC";

    const feedbacks = db.prepare(query).all(...params) as (Omit<Feedback, 'isPublic'> & { isPublic: number, userName?: string })[];

    return feedbacks.map(f => ({
      ...f,
      isPublic: Boolean(f.isPublic)
    }));
  },

  updateFeedbackSentiment(id: number, score: number | null, label: SentimentLabel | null) {
    const stmt = db.prepare(
      `UPDATE Feedback SET sentimentScore = ?, sentimentLabel = ?, updatedAt = datetime('now', 'localtime') WHERE id = ?`
    );
    stmt.run(score, label, id);
  }
};

export default dbOperations;
