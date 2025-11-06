const mysql = require('mysql2/promise');

const poolConfig = {
    host: 'localhost',
    user: 'root',
    password: 'database',
    database: 'movie_community_db'
};

async function addUserStatus() {
    let connection;
    try {
        connection = await mysql.createConnection(poolConfig);
        console.log('Connected to database.');

        // Check if column exists
        const [columns] = await connection.query(`
            SELECT COLUMN_NAME 
            FROM INFORMATION_SCHEMA.COLUMNS 
            WHERE TABLE_SCHEMA = 'movie_community_db' 
            AND TABLE_NAME = 'Users' 
            AND COLUMN_NAME = 'status'
        `);

        if (columns.length === 0) {
            await connection.query(`
                ALTER TABLE Users 
                ADD COLUMN status ENUM('active', 'suspended') DEFAULT 'active'
            `);
            console.log('Added status column to Users table.');
        } else {
            console.log('Status column already exists.');
        }

    } catch (error) {
        console.error('Error modifying table:', error);
    } finally {
        if (connection) await connection.end();
    }
}

addUserStatus();
