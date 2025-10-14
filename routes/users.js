const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Get My Profile
router.get('/profile', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT user_id, name, email, role, favorite_genres, created_at FROM Users WHERE user_id = ?', [req.session.user.id]);
        if (rows.length === 0) return res.status(404).json({ message: 'User not found' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Update Profile
router.put('/profile', isAuthenticated, async (req, res) => {
    const { name, favorite_genres } = req.body;
    try {
        await db.query('UPDATE Users SET name=?, favorite_genres=? WHERE user_id=?', [name, favorite_genres, req.session.user.id]);

        // Update Session info
        req.session.user.name = name;
        res.json({ message: 'Profile updated' });
    } catch (err) {
        res.status(500).json({ message: 'Error updating profile' });
    }
});

// Get Watchlist
router.get('/watchlist', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT w.*, m.title, m.poster_url 
            FROM Watchlist w
            JOIN Movies m ON w.movie_id = m.movie_id
            WHERE w.user_id = ?
        `, [req.session.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Add/Update Watchlist
router.post('/watchlist', isAuthenticated, async (req, res) => {
    const { movie_id, status } = req.body; // status: 'to-watch', 'watching', 'completed'
    try {
        // Upsert logic (Insert or Update)
        await db.query(`
            INSERT INTO Watchlist (user_id, movie_id, status) 
            VALUES (?, ?, ?) 
            ON DUPLICATE KEY UPDATE status = ?
        `, [req.session.user.id, movie_id, status, status]);

        // Notification Trigger
        if (status === 'to-watch') {
            await db.query('INSERT INTO Notifications (user_id, trigger_event) VALUES (?, ?)', [req.session.user.id, `Added movie ID ${movie_id} to watchlist`]);
        }

        res.json({ message: 'Watchlist updated' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error updating watchlist' });
    }
});

// Remove from Watchlist
router.delete('/watchlist/:movieId', isAuthenticated, async (req, res) => {
    try {
        await db.query('DELETE FROM Watchlist WHERE user_id = ? AND movie_id = ?', [req.session.user.id, req.params.movieId]);
        res.json({ message: 'Removed from watchlist' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Check Watchlist Status
router.get('/watchlist/check/:movieId', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT status FROM Watchlist WHERE user_id = ? AND movie_id = ?', [req.session.user.id, req.params.movieId]);
        if (rows.length > 0) {
            res.json({ inWatchlist: true, status: rows[0].status });
        } else {
            res.json({ inWatchlist: false });
        }
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Get User Stats
router.get('/stats', isAuthenticated, async (req, res) => {
    try {
        const userId = req.session.user.id;

        const [watched] = await db.query("SELECT COUNT(*) as count FROM Watchlist WHERE user_id = ? AND status = 'completed'", [userId]);
        const [reviews] = await db.query("SELECT COUNT(*) as count FROM Reviews WHERE user_id = ?", [userId]);
        const [friends] = await db.query("SELECT COUNT(*) as count FROM Friendships WHERE (sender_id = ? OR receiver_id = ?) AND status = 'accepted'", [userId, userId]);
        const [events] = await db.query("SELECT COUNT(*) as count FROM Events WHERE host_id = ?", [userId]);

        res.json({
            movies_watched: watched[0].count,
            reviews_written: reviews[0].count,
            friends: friends[0].count,
            events_hosted: events[0].count
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

// Friend Requests
router.post('/friends/request', isAuthenticated, async (req, res) => {
    const { receiver_id } = req.body;
    if (receiver_id == req.session.user.id) return res.status(400).json({ message: "Cannot friend yourself" });

    try {
        const [result] = await db.query('INSERT INTO Friendships (sender_id, receiver_id, status) VALUES (?, ?, "pending")', [req.session.user.id, receiver_id]);

        // Auto-accept after 3 seconds (Demo Feature)
        setTimeout(async () => {
            try {
                await db.query('UPDATE Friendships SET status = "accepted" WHERE friendship_id = ?', [result.insertId]);
                console.log(`Auto-accepted friendship ${result.insertId}`);
            } catch (e) {
                console.error('Auto-accept failed', e);
            }
        }, 3000);

        res.json({ message: 'Friend request sent' });
    } catch (err) {
        res.status(400).json({ message: 'Request already exists or error' });
    }
});

// List Friends
router.get('/friends', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT u.user_id, u.name, u.email, f.status, f.friendship_id
            FROM Friendships f
            JOIN Users u ON (u.user_id = f.sender_id OR u.user_id = f.receiver_id)
            WHERE (f.sender_id = ? OR f.receiver_id = ?) 
            AND u.user_id != ? AND f.status = 'accepted'
        `, [req.session.user.id, req.session.user.id, req.session.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Get Friend Requests
router.get('/friends/requests', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT u.user_id, u.name, u.email, f.friendship_id, f.created_at
            FROM Friendships f
            JOIN Users u ON u.user_id = f.sender_id
            WHERE f.receiver_id = ? AND f.status = 'pending'
        `, [req.session.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Accept Friend Request
router.post('/friends/accept', isAuthenticated, async (req, res) => {
    const { friendship_id } = req.body;
    try {
        await db.query('UPDATE Friendships SET status = "accepted" WHERE friendship_id = ? AND receiver_id = ?', [friendship_id, req.session.user.id]);

        // Notify Sender they were accepted
        const [fReq] = await db.query('SELECT sender_id FROM Friendships WHERE friendship_id = ?', [friendship_id]);
        if (fReq.length > 0) {
            await db.query('INSERT INTO Notifications (user_id, trigger_event) VALUES (?, ?)', [fReq[0].sender_id, `Your friend request was accepted by ${req.session.user.name}`]);
        }

        res.json({ message: 'Friend request accepted' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Decline Friend Request
router.post('/friends/decline', isAuthenticated, async (req, res) => {
    const { friendship_id } = req.body;
    try {
        await db.query('DELETE FROM Friendships WHERE friendship_id = ? AND receiver_id = ?', [friendship_id, req.session.user.id]);
        res.json({ message: 'Friend request declined' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Remove Friend
router.delete('/friends/:friendshipId', isAuthenticated, async (req, res) => {
    try {
        // Allow deleting if user is sender or receiver
        await db.query('DELETE FROM Friendships WHERE friendship_id = ? AND (sender_id = ? OR receiver_id = ?)', [req.params.friendshipId, req.session.user.id, req.session.user.id]);
        res.json({ message: 'Friend removed' });
    } catch (err) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// Get All Users (Suggestions)
// Excludes self and existing connections (pending or accepted)
router.get('/users', isAuthenticated, async (req, res) => {
    try {
        const [users] = await db.query(`
            SELECT user_id, name, email FROM Users 
            WHERE user_id != ? 
            AND user_id NOT IN (
                SELECT sender_id FROM Friendships WHERE receiver_id = ?
                UNION
                SELECT receiver_id FROM Friendships WHERE sender_id = ?
            )
            LIMIT 20
        `, [req.session.user.id, req.session.user.id, req.session.user.id]);
        res.json(users);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server Error' });
    }
});

module.exports = router;
