const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const schemaPath = path.join(__dirname, '../schema.sql');

async function initDB() {
    try {
        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        console.log('Read schema.sql...');

        // Connect without database selected
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'database', // Should match config
            multipleStatements: true
        });

        console.log('Executing schema...');
        await connection.query(schemaSql);
        console.log('Database initialized successfully!');

        await connection.end();
        process.exit(0);
    } catch (err) {
        console.error('Error initializing database:', err);
        process.exit(1);
    }
}

initDB();
