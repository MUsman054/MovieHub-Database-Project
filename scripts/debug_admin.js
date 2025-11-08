const mysql = require('mysql2/promise');
const poolConfig = {
    host: 'localhost',
    user: 'root',
    password: 'database',
    database: 'movie_community_db'
};

async function debugDB() {
    try {
        const connection = await mysql.createConnection(poolConfig);
        console.log('Connected.');

        // 1. List Tables
        const [tables] = await connection.query('SHOW TABLES');
        console.log('Tables:', tables.map(t => Object.values(t)[0]));

        // 2. Check Admin
        const [admins] = await connection.query('SELECT user_id, email, role FROM Users WHERE role="admin"');
        console.log('Admins:', admins);

        // 3. Test Query
        const [counts] = await connection.query('SELECT COUNT(*) as c FROM Users');
        console.log('User Count:', counts[0].c);

        await connection.end();
    } catch (err) {
        console.error('Error:', err.message);
    }
}

debugDB();
