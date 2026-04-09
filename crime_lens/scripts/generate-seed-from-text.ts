import fs from 'fs';
import path from 'path';

// Read the text file
const textFilePath = path.join(process.cwd(), 'text.txt');
const textContent = fs.readFileSync(textFilePath, 'utf8');

// Parse the table data
const lines = textContent.split('\n');
const accounts: Array<{
    email: string;
    password: string;
    role: string;
    department: string;
    name: string;
}> = [];

lines.forEach(line => {
    // Skip header/footer lines and empty lines
    if (line.includes('┌') || line.includes('├') || line.includes('└') || line.includes('Email') || line.trim() === '') {
        return;
    }

    // Parse table row
    const match = line.match(/\|\s*(\d+)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|/);
    if (match) {
        const [, index, email, password, role, department] = match;

        // Generate name from email
        const nameParts = email.split('@')[0].split('.');
        const formattedName = nameParts.map(part =>
            part.split('-').map(word =>
                word.charAt(0).toUpperCase() + word.slice(1)
            ).join(' ')
        ).join(' ');

        accounts.push({
            email: email.trim(),
            password: password.trim(),
            role: role.trim(),
            department: department.trim(),
            name: formattedName
        });
    }
});

// Generate TypeScript code for the seed script
console.log('// Generated accounts from text.txt');
console.log('const departmentStaff = [');
accounts.forEach((account, index) => {
    console.log(`  // ${account.department} - ${account.role}`);
    console.log(`  { email: '${account.email}', name: '${account.name}', role: '${account.role}', department: '${account.department}' },`);
});
console.log('];');

console.log('\n// Generated passwords');
console.log('const staffPasswords = await Promise.all([');
accounts.forEach(account => {
    console.log(`  hashPassword('${account.password}'),`);
});
console.log(']);');

console.log(`\n// Total accounts: ${accounts.length}`);
