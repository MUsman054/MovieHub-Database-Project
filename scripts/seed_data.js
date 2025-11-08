const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const dbConfig = require('../config/db'); // Ensure this exports config object or connection

// Hardcoded Data from HTML analysis
const users = [
    { name: 'Sarah Wilson', email: 'sarah@example.com', role: 'general' },
    { name: 'Mike Johnson', email: 'mike@example.com', role: 'general' },
    { name: 'Emma Davis', email: 'emma@example.com', role: 'general' },
    { name: 'Alex Brown', email: 'alex@example.com', role: 'general' },
    { name: 'Chris Lee', email: 'chris@example.com', role: 'general' },
    { name: 'Lisa Anderson', email: 'lisa@example.com', role: 'general' },
    { name: 'Tom Harris', email: 'tom@example.com', role: 'general' },
    { name: 'Rachel Green', email: 'rachel@example.com', role: 'general' },
    { name: 'System Admin', email: 'admin@moviehub.com', role: 'admin' }
];

const movies = [
    // Recommended
    { title: 'The Shawshank Redemption', release_year: 1994, rating: 9.3, poster: 'https://images.unsplash.com/photo-1594908900066-3f47337549d8?w=400', genres: ['Drama'] },
    { title: 'Pulp Fiction', release_year: 1994, rating: 8.9, poster: 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=400', genres: ['Crime', 'Drama'] },
    { title: 'Fight Club', release_year: 1999, rating: 8.8, poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400', genres: ['Drama'] },
    { title: 'Forrest Gump', release_year: 1994, rating: 8.8, poster: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400', genres: ['Drama', 'Romance'] },
    // Trending
    { title: 'The Dark Knight', release_year: 2008, rating: 9.0, poster: 'https://images.unsplash.com/photo-1594908900066-3f47337549d8?w=400', genres: ['Action', 'Crime', 'Drama'] },
    { title: 'Inception', release_year: 2010, rating: 8.8, poster: 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=400', genres: ['Action', 'Sci-Fi', 'Thriller'] },
    { title: 'Interstellar', release_year: 2014, rating: 8.7, poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400', genres: ['Adventure', 'Drama', 'Sci-Fi'] },
    { title: 'The Matrix', release_year: 1999, rating: 8.7, poster: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400', genres: ['Action', 'Sci-Fi'] },
    // Action
    { title: 'John Wick', release_year: 2014, rating: 7.4, poster: 'https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=400', genres: ['Action', 'Thriller'] },
    { title: 'Mad Max: Fury Road', release_year: 2015, rating: 8.1, poster: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=400', genres: ['Action', 'Sci-Fi'] },
    { title: 'Gladiator', release_year: 2000, rating: 8.5, poster: 'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?w=400', genres: ['Action', 'Drama'] },
    { title: 'Die Hard', release_year: 1988, rating: 8.2, poster: 'https://images.unsplash.com/photo-1512070679279-8988d32161be?w=400', genres: ['Action', 'Thriller'] },
    // Sci-Fi
    { title: 'Blade Runner 2049', release_year: 2017, rating: 8.0, poster: 'https://images.unsplash.com/photo-1518676590629-3dcbd9c5a5c9?w=400', genres: ['Sci-Fi', 'Drama'] },
    { title: 'Arrival', release_year: 2016, rating: 7.9, poster: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400', genres: ['Sci-Fi', 'Drama'] },
    { title: 'Ex Machina', release_year: 2014, rating: 7.7, poster: 'https://images.unsplash.com/photo-1574267432644-f74f8ec93027?w=400', genres: ['Sci-Fi', 'Thriller'] },
    { title: 'Dune', release_year: 2021, rating: 8.0, poster: 'https://images.unsplash.com/photo-1594908900066-3f47337549d8?w=400', genres: ['Sci-Fi', 'Adventure'] },
    // For Events
    { title: 'Avatar', release_year: 2009, rating: 7.9, poster: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400', genres: ['Action', 'Sci-Fi'] },
    { title: 'Iron Man', release_year: 2008, rating: 7.9, poster: 'https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=400', genres: ['Action', 'Sci-Fi'] },
    { title: 'The Shining', release_year: 1980, rating: 8.4, poster: 'https://images.unsplash.com/photo-1594908900066-3f47337549d8?w=400', genres: ['Horror'] }
];

const events = [
    { title: 'Avatar Watch Party', movie: 'Avatar', host: 'Alex Brown', date: '2025-11-15 20:00:00', desc: "Join us for an epic viewing..." },
    { title: 'Marvel Marathon', movie: 'Iron Man', host: 'Chris Lee', date: '2025-11-18 18:00:00', desc: "Phase One Marathon!" },
    { title: 'Classic Horror Night', movie: 'The Shining', host: 'Sarah Wilson', date: '2025-11-20 21:00:00', desc: "Spooky evening..." },
    { title: 'Nolan Night', movie: 'Inception', host: 'Mike Johnson', date: '2025-11-22 19:00:00', desc: "Double feature..." }
];

async function seed() {
    // Need to connect manually if dbConfig is just a pool
    const connection = await mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: 'database', // Update if needed
        database: 'movie_community_db'
    });

    try {
        console.log('Clearing old data...');
        await connection.execute('DELETE FROM Event_Participants');
        await connection.execute('DELETE FROM Events');
        await connection.execute('DELETE FROM Reviews');
        await connection.execute('DELETE FROM Movie_Genres');
        await connection.execute('DELETE FROM Genres');
        await connection.execute('DELETE FROM Movies');
        await connection.execute('DELETE FROM Friendships');
        await connection.execute('DELETE FROM Users');

        console.log('Seeding Users...');
        const userMap = {};
        const passwordHash = await bcrypt.hash('password123', 10);

        for (const u of users) {
            const [res] = await connection.execute(
                'INSERT INTO Users (name, email, password, role) VALUES (?, ?, ?, ?)',
                [u.name, u.email, passwordHash, u.role]
            );
            userMap[u.name] = res.insertId;
        }

        console.log('Seeding Genres & Movies...');
        const genreMap = {};
        const movieMap = {};

        for (const m of movies) {
            // Genres
            for (const gName of m.genres) {
                if (!genreMap[gName]) {
                    const [res] = await connection.execute('INSERT IGNORE INTO Genres (name) VALUES (?)', [gName]);
                    // If ignore, fetch id. Or just select.
                    const [rows] = await connection.execute('SELECT genre_id FROM Genres WHERE name = ?', [gName]);
                    genreMap[gName] = rows[0].genre_id;
                }
            }

            const [res] = await connection.execute(
                'INSERT INTO Movies (title, release_year, average_rating, poster_url) VALUES (?, ?, ?, ?)',
                [m.title, m.release_year, m.rating, m.poster]
            );
            const movieId = res.insertId;
            movieMap[m.title] = movieId;

            for (const gName of m.genres) {
                await connection.execute('INSERT INTO Movie_Genres (movie_id, genre_id) VALUES (?, ?)', [movieId, genreMap[gName]]);
            }
        }

        console.log('Seeding Events...');
        for (const e of events) {
            if (userMap[e.host] && movieMap[e.movie]) {
                await connection.execute(
                    'INSERT INTO Events (title, movie_id, host_id, description, event_datetime, capacity) VALUES (?, ?, ?, ?, ?, ?)',
                    [e.title, movieMap[e.movie], userMap[e.host], e.desc, e.date, 30]
                );
            }
        }

        console.log('Seeding Friendships...');
        // Make 'Sarah Wilson' friends with current user (assuming we login as someone else, or link amongst themselves)
        // Let's link Mike and Sarah
        await connection.execute('INSERT INTO Friendships (sender_id, receiver_id, status) VALUES (?, ?, ?)',
            [userMap['Sarah Wilson'], userMap['Mike Johnson'], 'accepted']);

        console.log('Seeding Completed!');
        process.exit(0);

    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
}

seed();
