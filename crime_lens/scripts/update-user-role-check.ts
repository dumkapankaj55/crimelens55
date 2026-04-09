import path from "path";
import Database from "better-sqlite3";

const dbPath = path.join(process.cwd(), "data", "crime_lens.db");
const db = new Database(dbPath);

type UserRow = {
    id: number;
    email: string;
    name: string;
    password: string;
    role: string;
    departmentId?: number | null;
    isActive?: number | null;
    lastLoginAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

try {
    console.log("Connecting to:", dbPath);
    db.pragma("foreign_keys = OFF");

    const users = db.prepare(`SELECT * FROM User`).all() as UserRow[];
    console.log(`Backing up ${users.length} users...`);

    db.transaction(() => {
        db.exec(`DROP TABLE IF EXISTS User__backup_new_roles;`);

        db.exec(`
      CREATE TABLE User__backup_new_roles (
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
            'DEPARTMENT_STAFF'
          )
        ),
        departmentId INTEGER,
        isActive BOOLEAN DEFAULT 1,
        lastLoginAt TEXT,
        createdAt TEXT NOT NULL DEFAULT (datetime('now')),
        updatedAt TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (departmentId) REFERENCES Department(id) ON DELETE SET NULL
      );
    `);

        users.forEach((user) => {
            db.prepare(`
        INSERT INTO User__backup_new_roles (
          id, email, name, password, role, departmentId, isActive, lastLoginAt, createdAt, updatedAt
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
                user.id,
                user.email,
                user.name,
                user.password,
                user.role,
                user.departmentId ?? null,
                user.isActive ?? 1,
                user.lastLoginAt ?? null,
                user.createdAt,
                user.updatedAt
            );
        });

        db.exec(`DROP TABLE User;`);
        db.exec(`ALTER TABLE User__backup_new_roles RENAME TO User;`);
    })();

    console.log("✅ User table role constraint updated successfully.");
} catch (error) {
    console.error("❌ Failed to update User role constraint:", error);
    process.exitCode = 1;
} finally {
    db.close();
}
