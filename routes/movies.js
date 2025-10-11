const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAdmin } = require('../middleware/authMiddleware');
// Get All Movies (with filters)
router.get('/', async (req, res) => {
    try {
        const { search, genre, sort } = req.query;
        let query = `
            SELECT m.*, GROUP_CONCAT(g.name) as genres 
            FROM Movies m
            LEFT JOIN Movie_Genres mg ON m.movie_id = mg.movie_id
            LEFT JOIN Genres g ON mg.genre_id = g.genre_id
        `;
        let params = [];
        let conditions = [];

        if (search) {
            conditions.push(`m.title LIKE ?`);
            params.push(`%${search}%`);
        }

        // Note: Genre filtering requires a simplified approach or Having clause if joined. 
        // For simplicity, we just filter title here or implement complex logic later.

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' GROUP BY m.movie_id';

        if (req.query.category) {
            if (req.query.category === 'trending') {
                query += ' ORDER BY average_rating DESC LIMIT 4';
            } else if (req.query.category === 'action') {
                query += ' HAVING genres LIKE "%Action%" LIMIT 4';
            } else if (req.query.category === 'scifi') {
                query += ' HAVING genres LIKE "%Sci-Fi%" LIMIT 4';
            } else if (req.query.category === 'recommended') {
                query += ' ORDER BY RAND() LIMIT 4';
            }
        } else {
            if (sort === 'rating') {
                query += ' ORDER BY average_rating DESC';
            } else if (sort === 'views') {
                query += ' ORDER BY view_count DESC';
            } else {
                query += ' ORDER BY release_year DESC'; // Default
            }
        }

        const [movies] = await db.query(query, params);
        res.json(movies);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get Trending Movies (Top 10 by Views)
router.get('/trending', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT * FROM Movies 
            ORDER BY view_count DESC 
            LIMIT 10
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Get Top Rated Movies (Top 10 by Rating)
router.get('/top-rated', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT * FROM Movies 
            ORDER BY average_rating DESC 
            LIMIT 10
        `);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Get Single Movie
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT m.*, GROUP_CONCAT(g.name) as genres 
            FROM Movies m
            LEFT JOIN Movie_Genres mg ON m.movie_id = mg.movie_id
            LEFT JOIN Genres g ON mg.genre_id = g.genre_id
            WHERE m.movie_id = ?
            GROUP BY m.movie_id
        `, [req.params.id]);

        if (rows.length === 0) return res.status(404).json({ message: 'Movie not found' });
        res.json(rows[0]);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Admin: Add Movie
router.post('/', isAdmin, async (req, res) => {
    const { title, synopsis, release_year, poster_url, genres } = req.body;
    // genres is array of genre_ids or names
    // For simplicity, assuming genre_ids passed or we'd need to lookup
    try {
        const [result] = await db.query(
            'INSERT INTO Movies (title, synopsis, release_year, poster_url) VALUES (?, ?, ?, ?)',
            [title, synopsis, release_year, poster_url]
        );
        const movieId = result.insertId;

        if (genres && Array.isArray(genres)) {
            // Link genres
            const genreValues = genres.map(gid => [movieId, gid]);
            await db.query('INSERT INTO Movie_Genres (movie_id, genre_id) VALUES ?', [genreValues]);
        }

        res.status(201).json({ message: 'Movie added', movieId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error adding movie' });
    }
});

// Admin: Update Movie
router.put('/:id', isAdmin, async (req, res) => {
    const { title, synopsis, release_year, poster_url } = req.body;
    try {
        await db.query(
            'UPDATE Movies SET title=?, synopsis=?, release_year=?, poster_url=? WHERE movie_id=?',
            [title, synopsis, release_year, poster_url, req.params.id]
        );
        res.json({ message: 'Movie updated' });
    } catch (err) {
        res.status(500).json({ message: 'Update failed' });
    }
});

// Admin: Delete Movie
router.delete('/:id', isAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM Movies WHERE movie_id=?', [req.params.id]);
        res.json({ message: 'Movie deleted' });
    } catch (err) {
        res.status(500).json({ message: 'Delete failed' });
    }
});

module.exports = router;
