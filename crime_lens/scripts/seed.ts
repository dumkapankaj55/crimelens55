import path from 'path';
import Database from 'better-sqlite3';
import { hash } from 'bcryptjs';

// Database path
const dbPath = path.join(process.cwd(), 'data', 'crime_lens.db');
const db = new Database(dbPath);

// Helper function to hash passwords
async function hashPassword(password: string): Promise<string> {
  return await hash(password, 10);
}

// Helper function to generate slug from department name
const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+| -+$/g, "")
    .replace(/-+/g, "-");

const alphanumeric = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Enable foreign keys
    db.pragma('foreign_keys = ON');

    // Hash passwords for main users
    const adminPassword = await hashPassword('adminadmin');
    const userPassword = await hashPassword('useruser');

    // Define departments
    const departments = [
      {
        name: 'Roads & Public Works (PWD)',
        description: 'Road maintenance, pothole repair, infrastructure',
        email: 'pwd@gmail.com',
        password: 'pwd123'
      },
      {
        name: 'Police',
        description: 'Local law enforcement',
        email: 'police@gmail.com',
        password: 'police123'
      },
      {
        name: 'Traffic Police',
        description: 'Traffic management and control',
        email: 'traffic@gmail.com',
        password: 'traffic123'
      },
      {
        name: 'Fire Department',
        description: 'Fire and rescue services',
        email: 'fire@gmail.com',
        password: 'fire123'
      },
      {
        name: 'Medical/Health Department',
        description: 'Emergency medical services',
        email: 'medical@gmail.com',
        password: 'medical123'
      },
      {
        name: 'Disaster Management',
        description: 'Natural disaster response',
        email: 'disaster@gmail.com',
        password: 'disaster123'
      },
      {
        name: 'Municipal Corporation',
        description: 'Sanitation, drainage, garbage management',
        email: 'municipal@gmail.com',
        password: 'municipal123'
      },
      {
        name: 'Electricity Department',
        description: 'Power supply and electrical issues',
        email: 'electricity@gmail.com',
        password: 'electricity123'
      },
      {
        name: 'Water Supply & Sewage',
        description: 'Water supply and sewage management',
        email: 'water@gmail.com',
        password: 'water123'
      },
      {
        name: 'Animal Control',
        description: 'Animal nuisance and control',
        email: 'animal@gmail.com',
        password: 'animal123'
      },
      {
        name: 'Women & Child Safety Cell',
        description: 'Women and child safety issues',
        email: 'womensafety@gmail.com',
        password: 'womensafety123'
      },
      {
        name: 'Cyber Crime Cell',
        description: 'Digital crimes division',
        email: 'cyber@gmail.com',
        password: 'cyber123'
      },
      {
        name: 'Environmental & Pollution Control',
        description: 'Environmental protection and pollution control',
        email: 'environment@gmail.com',
        password: 'environment123'
      },
      {
        name: 'Local Administration / District Office',
        description: 'Local administrative services',
        email: 'localadmin@gmail.com',
        password: 'localadmin123'
      },
      {
        name: 'Emergency Response Control Room',
        description: 'Emergency response coordination',
        email: 'emergency@gmail.com',
        password: 'emergency123'
      },
      {
        name: 'Other',
        description: 'Miscellaneous issues not covered by other departments',
        email: 'other@gmail.com',
        password: 'other123'
      }
    ];

    // Hash passwords for department users
    const deptPasswords = await Promise.all(
      departments.map(dept => hashPassword(dept.password))
    );

    // Generate department staff with hashed passwords
    const departmentStaff: Array<{
      email: string;
      name: string;
      role: 'DEPARTMENT_HEAD' | 'DEPARTMENT_STAFF';
      department: string;
      password: string;
    }> = [];

    for (const dept of departments) {
      const slug = slugify(dept.name);
      const passwordBase = alphanumeric(dept.name) || "department";

      // Add department head
      departmentStaff.push({
        email: `${slug}.head@crimelens.local`,
        name: `${dept.name} Department Head`,
        role: 'DEPARTMENT_HEAD',
        department: dept.name,
        password: `${passwordBase}Head@123`
      });

      // Add 3 staff members
      for (let i = 1; i <= 3; i++) {
        departmentStaff.push({
          email: `${slug}.staff${i}@crimelens.local`,
          name: `${dept.name} Staff ${i}`,
          role: 'DEPARTMENT_STAFF',
          department: dept.name,
          password: `${passwordBase}Staff${i}@123`
        });
      }
    }

    // Hash passwords for department staff
    const staffPasswords = await Promise.all(
      departmentStaff.map(staff => hashPassword(staff.password))
    );

    // Define report types - MUST MATCH GEMINI PROMPT EXACTLY
    const reportTypes = [
      { id: 'REPORT_CRIME', name: 'report crime', description: 'theft, assault, harassment, breaking-in, vandalism, suspicious activity' },
      { id: 'FIRE_OUTBREAK', name: 'Fire Outbreak', description: 'fire, smoke, burning objects' },
      { id: 'MEDICAL_EMERGENCY', name: 'Medical Emergency', description: 'injury, bleeding, collapse, unconscious person, visible distress' },
      { id: 'NATURAL_DISASTER', name: 'Natural Disaster', description: 'flood, storm damage, landslide, earthquake damage, fallen trees' },
      { id: 'VIOLENCE', name: 'Violence', description: 'fighting, mob behavior, weapon threat, domestic abuse' },
      { id: 'LOCALITY_ISSUE', name: 'locality issue', description: 'garbage overflow, broken roads, water leakage, drainage overflow, streetlight issues, unsafe structures, animal nuisance, damaged public property' },
      { id: 'OTHER', name: 'Other', description: 'anything not matching the above categories' }
    ];

    // Begin transaction
    const transaction = db.transaction(() => {
      console.log('🧹 Cleaning existing data...');

      // Clear existing data in correct order (respecting foreign keys)
      db.prepare(`DELETE FROM Feedback`).run();
      db.prepare(`DELETE FROM ReportAssignment`).run();
      db.prepare(`DELETE FROM Report`).run();
      db.prepare(`DELETE FROM User`).run();
      db.prepare(`DELETE FROM Department`).run();
      db.prepare(`DELETE FROM ReportType`).run();

      console.log('👥 Creating users...');

      // Insert admin user
      db.prepare(`
        INSERT INTO User (email, name, password, role)
        VALUES (?, ?, ?, 'ADMIN')
      `).run('admin@gmail.com', 'Admin User', adminPassword);

      // Insert regular user
      db.prepare(`
        INSERT INTO User (email, name, password, role)
        VALUES (?, ?, ?, 'USER')
      `).run('user@gmail.com', 'Regular User', userPassword);

      console.log('🏢 Creating departments...');

      // Insert departments and their users
      const insertDept = db.prepare(`
        INSERT INTO Department (name, description)
        VALUES (?, ?)
      `);

      const insertDeptUser = db.prepare(`
        INSERT INTO User (email, name, password, role, departmentId)
        VALUES (?, ?, ?, ?, ?)
      `);

      departments.forEach((dept, index) => {
        // Insert department
        const result = insertDept.run(dept.name, dept.description);

        // Insert department user
        insertDeptUser.run(
          dept.email,
          `${dept.name} Department`,
          deptPasswords[index],
          'DEPARTMENT',
          result.lastInsertRowid
        );
      });

      console.log('👨‍💼 Creating department heads and staff...');

      // Insert department heads and staff
      const insertStaffUser = db.prepare(`
        INSERT INTO User (email, name, password, role, departmentId)
        VALUES (?, ?, ?, ?, ?)
      `);

      const fetchDepartmentStmt = db.prepare(`SELECT id FROM Department WHERE name = ?`);

      departmentStaff.forEach((staff, index) => {
        const departmentRecord = fetchDepartmentStmt.get(staff.department) as { id: number } | undefined;

        if (!departmentRecord) {
          throw new Error(`Department not found: ${staff.department}`);
        }

        insertStaffUser.run(
          staff.email,
          staff.name,
          staffPasswords[index],
          staff.role,
          departmentRecord.id
        );
      });

      console.log('📋 Creating report types...');

      // Insert report types
      const insertReportType = db.prepare(`
        INSERT INTO ReportType (id, name, description)
        VALUES (?, ?, ?)
      `);

      reportTypes.forEach(type => {
        insertReportType.run(type.id, type.name, type.description);
      });

      console.log('✅ Database seeded successfully!');
    });

    transaction();

    // Print login credentials
    console.log('\n🔑 LOGIN CREDENTIALS:');
    console.log('==================');
    console.log('📧 Admin User:');
    console.log('   Email: admin@gmail.com');
    console.log('   Password: adminadmin');
    console.log('   Role: ADMIN');

    console.log('\n📧 Regular User:');
    console.log('   Email: user@gmail.com');
    console.log('   Password: useruser');
    console.log('   Role: USER');

    console.log('\n🏢 Department Accounts:');
    departments.forEach(dept => {
      console.log(`\n📁 ${dept.name}:`);
      console.log(`   Email: ${dept.email}`);
      console.log(`   Password: ${dept.password}`);
      console.log(`   Role: DEPARTMENT`);
    });

    console.log('\n👨‍💼 Department Heads & Staff:');
    departments.forEach(dept => {
      const slug = slugify(dept.name);
      const passwordBase = alphanumeric(dept.name) || "department";

      console.log(`\n📁 ${dept.name}:`);
      console.log(`   Head: ${slug}.head@crimelens.local / ${passwordBase}Head@123`);
      for (let i = 1; i <= 3; i++) {
        console.log(`   Staff ${i}: ${slug}.staff${i}@crimelens.local / ${passwordBase}Staff${i}@123`);
      }
    });

    console.log('\n🎉 Seeding completed successfully!');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    db.close();
  }
}

// Run the seeding
seedDatabase();
