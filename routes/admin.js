const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAdmin } = require('../middleware/authMiddleware');

// Helper for Audit Logging
async function logAction(adminId, actionType, targetTable, targetId, details) {
    try {
        await db.query(
            'INSERT INTO Audit_Logs (admin_id, action_type, target_table, target_id, details) VALUES (?, ?, ?, ?, ?)',
            [adminId, actionType, targetTable, targetId, details]
        );
    } catch (err) {
        console.error('Audit Log Error:', err);
    }
}

// --- STATS ROUTES ---

router.get('/stats/counts', isAdmin, async (req, res) => {
    try {
        const [users] = await db.query('SELECT COUNT(*) as count FROM Users');
        const [movies] = await db.query('SELECT COUNT(*) as count FROM Movies');
        const [reviews] = await db.query('SELECT COUNT(*) as count FROM Reviews');
        const [events] = await db.query('SELECT COUNT(*) as count FROM Events WHERE event_datetime > NOW()');

        res.json({
            users: users[0].count,
            movies: movies[0].count,
            reviews: reviews[0].count,
            active_events: events[0].count
        });
    } catch (err) {
        res.status(500).json({ message: 'Error fetching counts' });
    }
});

router.get('/stats/activity', isAdmin, async (req, res) => {
    try {
        const [recentUsers] = await db.query('SELECT name as description, "New User" as type, created_at FROM Users ORDER BY created_at DESC LIMIT 3');
        const [recentMovies] = await db.query('SELECT title as description, "Movie Added" as type, created_at FROM Movies ORDER BY created_at DESC LIMIT 3');
        const [recentReviews] = await db.query('SELECT CONCAT("Review on ", m.title) as description, "Review" as type, r.created_at FROM Reviews r JOIN Movies m ON r.movie_id = m.movie_id ORDER BY r.created_at DESC LIMIT 3');

        const activity = [...recentUsers, ...recentMovies, ...recentReviews]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, 5);

        res.json(activity);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching activity' });
    }
});

router.get('/stats/growth', isAdmin, async (req, res) => {
    try {
        const [userGrowth] = await db.query('SELECT COUNT(*) as count FROM Users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)');
        const [reviewGrowth] = await db.query('SELECT COUNT(*) as count FROM Reviews WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)');
        const [eventGrowth] = await db.query('SELECT COUNT(*) as count FROM Events WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)');

        res.json({
            users: userGrowth[0].count,
            reviews: reviewGrowth[0].count,
            events: eventGrowth[0].count
        });
    } catch (err) {
        res.status(500).json({ message: 'Error fetching growth' });
    }
});

router.get('/stats/moderation', isAdmin, async (req, res) => {
    try {
        const [pending] = await db.query('SELECT COUNT(*) as count FROM Reports WHERE status = "pending"');
        res.json({ pending: pending[0].count });
    } catch (err) {
        res.status(500).json({ message: 'Error fetching moderation stats' });
    }
});

// --- USER MANAGEMENT ---

router.get('/users', isAdmin, async (req, res) => {
    try {
        const { search, role, status } = req.query;
        let query = `
            SELECT u.user_id, u.name, u.email, u.role, u.status, u.created_at,
                   (SELECT COUNT(*) FROM Watchlist w WHERE w.user_id = u.user_id AND w.status='completed') as movies_watched,
                   (SELECT COUNT(*) FROM Reviews r WHERE r.user_id = u.user_id) as reviews_count
            FROM Users u
        `;
        let params = [];
        let conditions = [];

        if (search) {
            conditions.push(`(u.name LIKE ? OR u.email LIKE ?)`);
            params.push(`%${search}%`, `%${search}%`);
        }
        if (role) {
            conditions.push(`u.role = ?`);
            params.push(role);
        }
        if (status) {
            if (status === 'suspended') {
                conditions.push(`u.status = 'suspended'`);
            } else if (status === 'active') {
                conditions.push(`u.status = 'active'`);
            }
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY u.created_at DESC';

        const [users] = await db.query(query, params);
        res.json(users);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error fetching users' });
    }
});

router.post('/users/:id/suspend', isAdmin, async (req, res) => {
    try {
        const userId = req.params.id;
        const [user] = await db.query('SELECT status FROM Users WHERE user_id = ?', [userId]);
        if (user.length === 0) return res.status(404).json({ message: 'User not found' });

        const newStatus = user[0].status === 'suspended' ? 'active' : 'suspended';
        await db.query('UPDATE Users SET status = ? WHERE user_id = ?', [newStatus, userId]);

        logAction(req.session.user.id, `User ${newStatus === 'suspended' ? 'Suspended' : 'Activated'}`, 'Users', userId, `Changed status to ${newStatus}`);

        res.json({ message: `User ${newStatus === 'active' ? 'activated' : 'suspended'} successfully` });
    } catch (err) {
        res.status(500).json({ message: 'Error updating user status' });
    }
});

router.delete('/users/:id', isAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM Users WHERE user_id = ?', [req.params.id]);

        logAction(req.session.user.id, 'User Deleted', 'Users', req.params.id, 'Deleted user account');

        res.json({ message: 'User deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting user' });
    }
});

// --- GENRE MANAGEMENT ---

router.get('/genres', isAdmin, async (req, res) => {
    try {
        const [genres] = await db.query(`
            SELECT g.*, COUNT(mg.movie_id) as movie_count 
            FROM Genres g
            LEFT JOIN Movie_Genres mg ON g.genre_id = mg.genre_id
            GROUP BY g.genre_id
            ORDER BY g.name
        `);
        res.json(genres);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching genres' });
    }
});

router.post('/genres', isAdmin, async (req, res) => {
    try {
        const { name } = req.body;
        if (!name) return res.status(400).json({ message: 'Name is required' });

        const [resDb] = await db.query('INSERT INTO Genres (name) VALUES (?)', [name]);

        logAction(req.session.user.id, 'Genre Added', 'Genres', resDb.insertId, `Added genre ${name}`);

        res.json({ message: 'Genre added successfully' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Genre already exists' });
        res.status(500).json({ message: 'Error adding genre' });
    }
});

router.delete('/genres/:id', isAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM Genres WHERE genre_id = ?', [req.params.id]);

        logAction(req.session.user.id, 'Genre Deleted', 'Genres', req.params.id, 'Deleted genre');

        res.json({ message: 'Genre deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting genre' });
    }
});

// --- MODERATION ---

router.get('/moderation/flagged', isAdmin, async (req, res) => {
    try {
        const [reports] = await db.query(`
            SELECT r.*, u.name as reporter_name 
            FROM Reports r
            JOIN Users u ON r.reporter_id = u.user_id
            WHERE r.status = 'pending'
            ORDER BY r.created_at DESC
        `);
        res.json(reports);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching moderation queue' });
    }
});

router.post('/moderation/approve/:reportId', isAdmin, async (req, res) => {
    try {
        await db.query('UPDATE Reports SET status = "resolved" WHERE report_id = ?', [req.params.reportId]);

        const adminId = req.session.user.id;
        logAction(adminId, 'Content Approved', 'Reports', req.params.reportId, 'Dismissed report/Approved content');

        res.json({ message: 'Report dismissed/Content approved' });
    } catch (err) {
        res.status(500).json({ message: 'Error approving content' });
    }
});

router.delete('/moderation/content/:reportId', isAdmin, async (req, res) => {
    try {
        const reportId = req.params.reportId;
        const [rep] = await db.query('SELECT * FROM Reports WHERE report_id = ?', [reportId]);
        if (rep.length === 0) return res.status(404).json({ message: 'Report not found' });

        const { target_type, target_id } = rep[0];

        if (target_type === 'post') {
            await db.query('DELETE FROM Discussion_Posts WHERE post_id = ?', [target_id]);
        } else if (target_type === 'review') {
            await db.query('DELETE FROM Reviews WHERE review_id = ?', [target_id]);
        }

        await db.query('UPDATE Reports SET status = "resolved" WHERE report_id = ?', [reportId]);

        const adminId = req.session.user.id;
        logAction(adminId, 'Content Deleted', target_type, target_id, `Deleted ${target_type} based on report #${reportId}`);

        res.json({ message: 'Content deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting content' });
    }
});

// --- REPORTS & AUDIT LOGS ---

router.get('/reports/top-movies', isAdmin, async (req, res) => {
    try {
        // Fallback if view doesn't exist yet, manual query
        const [rows] = await db.query(`
            SELECT m.title, m.view_count, m.average_rating 
            FROM Movies m 
            ORDER BY m.view_count DESC LIMIT 10
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

router.get('/reports/active-users', isAdmin, async (req, res) => {
    try {
        // Fallback query for active users
        const [rows] = await db.query(`
            SELECT u.*, COUNT(r.review_id) as review_count 
            FROM Users u 
            LEFT JOIN Reviews r ON u.user_id = r.user_id
            GROUP BY u.user_id
            ORDER BY review_count DESC LIMIT 10
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

router.get('/reports/popular-movies', isAdmin, async (req, res) => {
    try {
        // Fallback query
        const [rows] = await db.query(`
            SELECT m.title, m.average_rating, m.release_year
            FROM Movies m 
            ORDER BY m.average_rating DESC LIMIT 10
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Error' });
    }
});

router.get('/audit-logs', isAdmin, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT l.*, u.name as admin_name 
            FROM Audit_Logs l
            LEFT JOIN Users u ON l.admin_id = u.user_id
            ORDER BY l.timestamp DESC 
            LIMIT 100
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching audit logs' });
    }
});

module.exports = router;
