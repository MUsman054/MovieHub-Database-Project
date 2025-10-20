const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Get My Notifications
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM Notifications WHERE user_id = ? ORDER BY created_at DESC', [req.session.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Mark One as Read
router.put('/:id/read', isAuthenticated, async (req, res) => {
    try {
        await db.query('UPDATE Notifications SET is_seen = TRUE WHERE notification_id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
        res.json({ message: 'Marked as read' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Mark All as Read
router.put('/read-all', isAuthenticated, async (req, res) => {
    try {
        await db.query('UPDATE Notifications SET is_seen = TRUE WHERE user_id = ?', [req.session.user.id]);
        res.json({ message: 'All marked as read' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
