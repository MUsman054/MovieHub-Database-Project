const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Get Chat History with a Friend
router.get('/history/:friendId', isAuthenticated, async (req, res) => {
    try {
        const friendId = req.params.friendId;
        const userId = req.session.user.id;

        // Mark as read
        await db.query('UPDATE Messages SET is_read = TRUE WHERE sender_id = ? AND receiver_id = ?', [friendId, userId]);

        const [rows] = await db.query(`
            SELECT * FROM Messages 
            WHERE (sender_id = ? AND receiver_id = ?) 
            OR (sender_id = ? AND receiver_id = ?)
            ORDER BY created_at ASC
        `, [userId, friendId, friendId, userId]);

        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// Send Message
router.post('/send', isAuthenticated, async (req, res) => {
    const { receiver_id, content } = req.body;
    const sender_id = req.session.user.id;
    try {
        const [result] = await db.query('INSERT INTO Messages (sender_id, receiver_id, content) VALUES (?, ?, ?)', [sender_id, receiver_id, content]);

        // Auto-reply Logic (Bot Feature)
        setTimeout(async () => {
            try {
                await db.query('INSERT INTO Messages (sender_id, receiver_id, content) VALUES (?, ?, ?)', [receiver_id, sender_id, '👍']);
                // Notification Trigger
                await db.query('INSERT INTO Notifications (user_id, trigger_event) VALUES (?, ?)', [sender_id, 'New message from friend: 👍']);
            } catch (e) {
                console.error('Auto-reply failed', e);
            }
        }, 1500); // 1.5s delay for realism

        res.json({ message: 'Message sent', messageId: result.insertId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
