const db = require('../config/db');

async function createTable() {
    try {
        console.log('Checking Messages table...');

        await db.query(`
            CREATE TABLE IF NOT EXISTS Messages (
                message_id INT AUTO_INCREMENT PRIMARY KEY,
                sender_id INT NOT NULL,
                receiver_id INT NOT NULL,
                content TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                is_read BOOLEAN DEFAULT FALSE,
                FOREIGN KEY (sender_id) REFERENCES Users(user_id) ON DELETE CASCADE,
                FOREIGN KEY (receiver_id) REFERENCES Users(user_id) ON DELETE CASCADE
            )
        `);

        console.log('Messages table created successfully (or already existed).');
        process.exit(0);

    } catch (err) {
        console.error('Error creating table:', err);
        process.exit(1);
    }
}

createTable();
