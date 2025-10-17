const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAuthenticated } = require('../middleware/authMiddleware');

// Restricted Words List (Mock)
const RESTRICTED_WORDS = ['spam', 'bad', 'fake', 'hate', 'stupid'];

function containsRestrictedWords(text) {
    if (!text) return false;
    const lower = text.toLowerCase();
    return RESTRICTED_WORDS.some(word => lower.includes(word));
}

// === REVIEWS ===
router.post('/reviews', isAuthenticated, async (req, res) => {
    const { movie_id, rating, review_text } = req.body;
    try {
        // Auto-Moderation
        if (containsRestrictedWords(review_text)) {
            await db.query(`
                INSERT INTO Reviews (user_id, movie_id, rating, review_text)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE rating=?, review_text=?
            `, [req.session.user.id, movie_id, rating, review_text, rating, review_text]);

            // Get the ID
            const [rows] = await db.query('SELECT review_id FROM Reviews WHERE user_id=? AND movie_id=?', [req.session.user.id, movie_id]);
            const reviewId = rows[0].review_id;

            // Report
            await db.query('INSERT INTO Reports (reporter_id, target_type, target_id, reason, status) VALUES (?, "review", ?, "Automatic: Restricted content", "pending")',
                [req.session.user.id, reviewId]);

            // Log to Audit Trail (User Action)
            await db.query('INSERT INTO Audit_Logs (admin_id, action_type, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
                [req.session.user.id, 'User Review Flagged', 'Reviews', reviewId, 'Review containing restricted words posted']);

            return res.json({ message: 'Review submitted for moderation' });
        }

        await db.query(`
            INSERT INTO Reviews (user_id, movie_id, rating, review_text)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE rating=?, review_text=?
        `, [req.session.user.id, movie_id, rating, review_text, rating, review_text]);

        // Log to Audit Trail (User Action)
        const [rows] = await db.query('SELECT review_id FROM Reviews WHERE user_id=? AND movie_id=?', [req.session.user.id, movie_id]);
        if (rows.length > 0) {
            await db.query('INSERT INTO Audit_Logs (admin_id, action_type, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
                [req.session.user.id, 'User Review Added', 'Reviews', rows[0].review_id, `Review added for movie ${movie_id}`]);
        }

        res.json({ message: 'Review saved' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error saving review' });
    }
});

router.delete('/reviews/:movieId', isAuthenticated, async (req, res) => {
    try {
        await db.query('DELETE FROM Reviews WHERE user_id = ? AND movie_id = ?', [req.session.user.id, req.params.movieId]);
        res.json({ message: 'Review deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

router.get('/reviews/:movieId', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.*, u.name as user_name 
            FROM Reviews r
            JOIN Users u ON r.user_id = u.user_id
            WHERE r.movie_id = ?
            ORDER BY r.created_at DESC
        `, [req.params.movieId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// === DISCUSSION FORUM ===
router.post('/posts', isAuthenticated, async (req, res) => {
    const { movie_id, content } = req.body;
    try {
        const [result] = await db.query('INSERT INTO Discussion_Posts (user_id, movie_id, content) VALUES (?, ?, ?)', [req.session.user.id, movie_id, content]);
        const postId = result.insertId;

        // Check for restricted words
        const isRestricted = containsRestrictedWords(content);
        const reportReason = isRestricted ? "Automatic: Restricted content" : "New Post for Review";
        const auditAction = isRestricted ? 'User Post Flagged' : 'User Post Added';
        const auditDetails = isRestricted ? 'Post containing restricted words' : 'User created a new discussion post';

        // ALWAYS Report for Moderation (as requested)
        await db.query('INSERT INTO Reports (reporter_id, target_type, target_id, reason, status) VALUES (?, "post", ?, ?, "pending")',
            [req.session.user.id, postId, reportReason]);

        // Audit Log
        await db.query('INSERT INTO Audit_Logs (admin_id, action_type, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
            [req.session.user.id, auditAction, 'Discussion_Posts', postId, auditDetails]);

        if (isRestricted) {
            return res.json({ message: 'Post submitted for review (Potential Restricted Content)' });
        }

        res.json({ message: 'Post created and submitted for moderation' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error creating post' });
    }
});

router.get('/posts/:movieId', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT p.*, u.name as user_name, 
            (SELECT COUNT(*) FROM Post_Likes WHERE post_id = p.post_id) as likes
            FROM Discussion_Posts p
            JOIN Users u ON p.user_id = u.user_id
            WHERE p.movie_id = ?
            ORDER BY p.created_at DESC
        `, [req.params.movieId]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

router.post('/posts/:id/like', isAuthenticated, async (req, res) => {
    try {
        await db.query('INSERT IGNORE INTO Post_Likes (post_id, user_id) VALUES (?, ?)', [req.params.id, req.session.user.id]);
        res.json({ message: 'Liked' });
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

router.post('/posts/:id/comments', isAuthenticated, async (req, res) => {
    try {
        await db.query('INSERT INTO Post_Comments (post_id, user_id, content) VALUES (?, ?, ?)',
            [req.params.id, req.session.user.id, req.body.content]);
        res.json({ message: 'Comment added' });
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

router.get('/posts/:id/comments', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT c.*, u.name as user_name 
            FROM Post_Comments c
            JOIN Users u ON c.user_id = u.user_id
            WHERE c.post_id = ?
            ORDER BY c.created_at ASC
        `, [req.params.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

router.delete('/posts/:id', isAuthenticated, async (req, res) => {
    try {
        await db.query('DELETE FROM Discussion_Posts WHERE post_id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
        res.json({ message: 'Post deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

router.delete('/comments/:id', isAuthenticated, async (req, res) => {
    try {
        await db.query('DELETE FROM Post_Comments WHERE comment_id = ? AND user_id = ?', [req.params.id, req.session.user.id]);
        res.json({ message: 'Comment deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

// === EVENTS ===
router.post('/events', isAuthenticated, async (req, res) => {
    const { title, movie_id, description, event_datetime, capacity } = req.body;

    // Check Overlap (Business Logic)
    try {
        // Simplified overlap check in Node instead of Procedure for robust error handling
        const [conflicts] = await db.query(`
            SELECT * FROM Events 
            WHERE host_id = ? 
            AND ABS(TIMESTAMPDIFF(MINUTE, event_datetime, ?)) < 120
        `, [req.session.user.id, event_datetime]);

        if (conflicts.length > 0) {
            return res.status(400).json({ message: 'You have another event at this time.' });
        }

        await db.query(`
            INSERT INTO Events (title, movie_id, host_id, description, event_datetime, capacity)
            VALUES (?, ?, ?, ?, ?, ?)
        `, [title, movie_id, req.session.user.id, description, event_datetime, capacity]);

        await db.query(`INSERT INTO Notifications (user_id, trigger_event) VALUES (?, ?)`, [req.session.user.id, `You hosted a new event: ${title}`]);
        res.status(201).json({ message: 'Event created' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error creating event' });
    }
});

router.post('/events/:id/join', isAuthenticated, async (req, res) => {
    try {
        await db.query('INSERT INTO Event_Participants (event_id, user_id) VALUES (?, ?)', [req.params.id, req.session.user.id]);
        await db.query('INSERT INTO Notifications (user_id, trigger_event) VALUES (?, ?)', [req.session.user.id, `You joined an event`]);
        res.json({ message: 'Joined event' });
    } catch (err) {
        // likely duplicate
        res.status(400).json({ message: 'Already joined or error' });
    }
});

router.get('/events', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT e.*, m.title as movie_title, u.name as host_name,
            (SELECT COUNT(*) FROM Event_Participants WHERE event_id = e.event_id) as participants_count
            FROM Events e
            JOIN Movies m ON e.movie_id = m.movie_id
            JOIN Users u ON e.host_id = u.user_id
            ORDER BY e.event_datetime ASC
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// === CHAT ===
router.post('/messages', isAuthenticated, async (req, res) => {
    const { receiver_id, content } = req.body;
    try {
        // Check friendship
        const [friendship] = await db.query(`
            SELECT 1 FROM Friendships 
            WHERE ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)) 
            AND status = 'accepted'
        `, [req.session.user.id, receiver_id, receiver_id, req.session.user.id]);

        if (friendship.length === 0) return res.status(403).json({ message: 'Must be friends to chat' });

        await db.query('INSERT INTO Messages (sender_id, receiver_id, content) VALUES (?, ?, ?)', [req.session.user.id, receiver_id, content]);
        res.json({ message: 'Message sent' });
    } catch (err) {
        res.status(500).json({ message: 'Error sending message' });
    }
});

router.get('/messages/:friendId', isAuthenticated, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT * FROM Messages 
            WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
            ORDER BY created_at ASC
        `, [req.session.user.id, req.params.friendId, req.params.friendId, req.session.user.id]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching messages' });
    }
});

module.exports = router;
