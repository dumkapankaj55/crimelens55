import path from "path";
import Database from "better-sqlite3";
import { hashSync } from "bcryptjs";

const dbPath = path.join(process.cwd(), "data", "crime_lens.db");
const db = new Database(dbPath);

type DepartmentSeed = {
    name: string;
    description: string;
    slug?: string;
};

type SeedRole = "DEPARTMENT_HEAD" | "DEPARTMENT_STAFF";

interface SeedUser {
    email: string;
    name: string;
    password: string;
    role: SeedRole;
}

const departments: DepartmentSeed[] = [
    { name: "Police", description: "City and state level law enforcement" },
    { name: "Traffic Police", description: "Traffic regulation and road safety" },
    { name: "Fire Department", description: "Fire fighting and rescue operations" },
    { name: "Medical/Health Department", description: "Ambulance and emergency medical services" },
    { name: "Disaster Management", description: "Disaster relief and coordination" },
    { name: "Municipal Corporation", description: "Urban civic body and maintenance" },
    { name: "Electricity Department", description: "Power supply and electrical faults" },
    { name: "Water Supply & Sewage", description: "Water distribution and drainage" },
    { name: "Roads & Public Works (PWD)", description: "Road construction and public works" },
    { name: "Animal Control", description: "Animal rescue and stray management" },
    { name: "Women & Child Safety Cell", description: "Protection services for women and children" },
    { name: "Cyber Crime Cell", description: "Investigation of cyber offences" },
    { name: "Environmental & Pollution Control", description: "Air, water and waste monitoring" },
    { name: "Local Administration / District Office", description: "District level administrative services" },
    { name: "Emergency Response Control Room", description: "Centralized emergency coordination" },
    { name: "Other", description: "Fallback department for uncategorized reports" },
];

const slugify = (value: string) =>
    value
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+| -+$/g, "")
        .replace(/-+/g, "-");

const alphanumeric = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

try {
    console.log("Connecting to:", dbPath);
    db.pragma("foreign_keys = ON");

    const upsertDepartmentStmt = db.prepare(`
    INSERT INTO Department (name, description, createdAt, updatedAt)
    VALUES (?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(name) DO UPDATE SET
      description = excluded.description,
      updatedAt = datetime('now')
  `);

    const fetchDepartmentStmt = db.prepare(`SELECT id FROM Department WHERE name = ?`);

    const upsertUserStmt = db.prepare(`
    INSERT INTO User (email, name, password, role, departmentId, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(email) DO UPDATE SET
      name = excluded.name,
      password = excluded.password,
      role = excluded.role,
      departmentId = excluded.departmentId,
      updatedAt = datetime('now')
  `);

    const credentialSummary: Array<{ email: string; password: string; role: string; department: string }> = [];

    db.transaction(() => {
        departments.forEach((dept) => {
            upsertDepartmentStmt.run(dept.name, dept.description);
            const departmentRecord = fetchDepartmentStmt.get(dept.name) as { id: number } | undefined;

            if (!departmentRecord) {
                throw new Error(`Unable to fetch department id for ${dept.name}`);
            }

            const slug = dept.slug ?? slugify(dept.name);
            const passwordBase = alphanumeric(dept.slug ?? dept.name) || "department";

            const users: SeedUser[] = [
                {
                    email: `${slug}.head@crimelens.local`,
                    name: `${dept.name} Department Head`,
                    role: "DEPARTMENT_HEAD",
                    password: `${passwordBase}Head@123`,
                },
                ...Array.from({ length: 3 }).map((_, index) => ({
                    email: `${slug}.staff${index + 1}@crimelens.local`,
                    name: `${dept.name} Staff ${index + 1}`,
                    role: "DEPARTMENT_STAFF" as SeedRole,
                    password: `${passwordBase}Staff${index + 1}@123`,
                })),
            ];

            users.forEach((user) => {
                upsertUserStmt.run(
                    user.email,
                    user.name,
                    hashSync(user.password, 10),
                    user.role,
                    departmentRecord.id
                );

                credentialSummary.push({
                    email: user.email,
                    password: user.password,
                    role: user.role,
                    department: dept.name,
                });
            });
        });
    })();

    console.log(`✅ Processed ${departments.length} departments.`);
    console.log(`✅ Upserted ${credentialSummary.length} department users (1 head + 3 staff each).`);
    console.table(credentialSummary);
} catch (error) {
    console.error("❌ Failed to upsert departments/users:", error);
    process.exitCode = 1;
} finally {
    db.close();
}
