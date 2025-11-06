const mysql = require('mysql2/promise');
const dbConfig = require('../config/db').config; // Accessing the .config property if exported that way, or just requiring db module logic

// We need to connect directly to create table, so we'll use base config

const poolConfig = {
    host: 'localhost',
    user: 'root',
    password: 'database',
    database: 'movie_community_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

async function createReportsTable() {
    let connection;
    try {
        connection = await mysql.createConnection(poolConfig);
        console.log('Connected to database.');

        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS Reports (
                report_id INT AUTO_INCREMENT PRIMARY KEY,
                reporter_id INT NOT NULL,
                target_type ENUM('post', 'review', 'user') NOT NULL,
                target_id INT NOT NULL,
                reason TEXT NOT NULL,
                status ENUM('pending', 'resolved', 'dismissed') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (reporter_id) REFERENCES Users(user_id) ON DELETE CASCADE
            );
        `;

        await connection.execute(createTableQuery);
        console.log('Reports table created or already exists.');

    } catch (error) {
        console.error('Error creating table:', error);
    } finally {
        if (connection) await connection.end();
    }
}

createReportsTable();
