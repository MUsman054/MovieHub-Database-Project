const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

const poolConfig = {
    host: 'localhost',
    user: 'root',
    password: 'database',
    database: 'movie_community_db'
};

async function createAdmin() {
    try {
        const connection = await mysql.createConnection(poolConfig);
        console.log('Connected.');

        const email = 'admin@moviehub.com';
        const password = 'admin'; // Simple password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Check if exists
        const [existing] = await connection.query('SELECT * FROM Users WHERE email = ?', [email]);
        if (existing.length > 0) {
            console.log('Admin user already exists.');
            // Ensure role is admin
            await connection.query('UPDATE Users SET role="admin" WHERE email = ?', [email]);
        } else {
            await connection.query(`
                INSERT INTO Users (name, email, password, role)
                VALUES ('System Admin', ?, ?, 'admin')
            `, [email, hashedPassword]);
            console.log('Admin user created. Email: admin@moviehub.com, Pass: admin');
        }

        await connection.end();
    } catch (err) {
        console.error('Error:', err);
    }
}

createAdmin();
