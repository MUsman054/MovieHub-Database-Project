const db = require('../config/db');

async function createTable() {
    try {
        console.log('Checking Notifications table...');

        await db.query(`
            CREATE TABLE IF NOT EXISTS Notifications (
                notification_id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                trigger_event TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                is_seen BOOLEAN DEFAULT FALSE,
                FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
            )
        `);

        console.log('Notifications table created successfully (or already existed).');
        process.exit(0);

    } catch (err) {
        console.error('Error creating table:', err);
        process.exit(1);
    }
}

createTable();
