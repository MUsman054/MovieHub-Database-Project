-- -- Database Schema for Movie Community Management System

-- -- Drop Database if exists (for fresh start) - Optional, be careful in production
-- DROP DATABASE IF EXISTS movie_community_db;
-- CREATE DATABASE movie_community_db;
-- USE movie_community_db;

-- -- 1. User Management Module
-- CREATE TABLE Users (
--     user_id INT AUTO_INCREMENT PRIMARY KEY,
--     name VARCHAR(100) NOT NULL,
--     email VARCHAR(100) UNIQUE NOT NULL,
--     password VARCHAR(255) NOT NULL, -- Hashed password
--     role ENUM('general', 'admin') DEFAULT 'general',
--     favorite_genres TEXT, -- Comma separated or JSON
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-- );

-- CREATE TABLE Friendships (
--     friendship_id INT AUTO_INCREMENT PRIMARY KEY,
--     sender_id INT NOT NULL,
--     receiver_id INT NOT NULL,
--     status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending',
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (sender_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     FOREIGN KEY (receiver_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     CONSTRAINT unique_friendship UNIQUE (sender_id, receiver_id),
--     CHECK (sender_id != receiver_id)
-- );

-- -- 2. Movies Module
-- CREATE TABLE Genres (
--     genre_id INT AUTO_INCREMENT PRIMARY KEY,
--     name VARCHAR(50) UNIQUE NOT NULL
-- );

-- CREATE TABLE Movies (
--     movie_id INT AUTO_INCREMENT PRIMARY KEY,
--     title VARCHAR(255) NOT NULL,
--     synopsis TEXT,
--     release_year INT,
--     poster_url VARCHAR(255),
--     average_rating DECIMAL(3, 2) DEFAULT 0.0,
--     view_count INT DEFAULT 0, -- For trending
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-- );

-- CREATE TABLE Movie_Genres (
--     movie_id INT,
--     genre_id INT,
--     PRIMARY KEY (movie_id, genre_id),
--     FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
--     FOREIGN KEY (genre_id) REFERENCES Genres(genre_id) ON DELETE CASCADE
-- );

-- -- 3. Watchlist & History
-- CREATE TABLE Watchlist (
--     id INT AUTO_INCREMENT PRIMARY KEY,
--     user_id INT NOT NULL,
--     movie_id INT NOT NULL,
--     status ENUM('to-watch', 'watching', 'completed') DEFAULT 'to-watch',
--     last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
--     CONSTRAINT unique_watchlist_entry UNIQUE (user_id, movie_id)
-- );

-- CREATE TABLE AccessHistory ( -- Tracking history strictly
--    history_id INT AUTO_INCREMENT PRIMARY KEY,
--    user_id INT NOT NULL,
--    movie_id INT NOT NULL,
--    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--    FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE
-- );

-- -- 4. Reviews & Discussion
-- CREATE TABLE Reviews (
--     review_id INT AUTO_INCREMENT PRIMARY KEY,
--     user_id INT NOT NULL,
--     movie_id INT NOT NULL,
--     rating INT CHECK (rating BETWEEN 1 AND 10),
--     review_text TEXT,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
--     CONSTRAINT unique_review UNIQUE (user_id, movie_id)
-- );

-- CREATE TABLE Discussion_Posts (
--     post_id INT AUTO_INCREMENT PRIMARY KEY,
--     user_id INT NOT NULL,
--     movie_id INT NOT NULL,
--     content TEXT NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE
-- );

-- CREATE TABLE Post_Comments (
--     comment_id INT AUTO_INCREMENT PRIMARY KEY,
--     post_id INT NOT NULL,
--     user_id INT NOT NULL,
--     content TEXT NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (post_id) REFERENCES Discussion_Posts(post_id) ON DELETE CASCADE,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
-- );

-- CREATE TABLE Post_Likes (
--     like_id INT AUTO_INCREMENT PRIMARY KEY,
--     post_id INT NOT NULL,
--     user_id INT NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (post_id) REFERENCES Discussion_Posts(post_id) ON DELETE CASCADE,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     CONSTRAINT unique_like UNIQUE (post_id, user_id)
-- );

-- -- 5. Events
-- CREATE TABLE Events (
--     event_id INT AUTO_INCREMENT PRIMARY KEY,
--     title VARCHAR(150) NOT NULL,
--     movie_id INT NOT NULL,
--     host_id INT NOT NULL,
--     description TEXT,
--     event_datetime DATETIME NOT NULL,
--     capacity INT DEFAULT 10,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
--     FOREIGN KEY (host_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     CHECK (capacity > 0)
--     -- Complex constraint for overlaps handled in App logic usually, or Trigger
-- );

-- CREATE TABLE Event_Participants (
--     participation_id INT AUTO_INCREMENT PRIMARY KEY,
--     event_id INT NOT NULL,
--     user_id INT NOT NULL,
--     status ENUM('joined', 'left') DEFAULT 'joined',
--     joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     FOREIGN KEY (event_id) REFERENCES Events(event_id) ON DELETE CASCADE,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     CONSTRAINT unique_participant UNIQUE (event_id, user_id)
-- );

-- -- 6. Chat & Notification
-- CREATE TABLE Messages (
--     message_id INT AUTO_INCREMENT PRIMARY KEY,
--     sender_id INT NOT NULL,
--     receiver_id INT NOT NULL,
--     content TEXT NOT NULL,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     is_read BOOLEAN DEFAULT FALSE,
--     FOREIGN KEY (sender_id) REFERENCES Users(user_id) ON DELETE CASCADE,
--     FOREIGN KEY (receiver_id) REFERENCES Users(user_id) ON DELETE CASCADE
-- );

-- CREATE TABLE Notifications (
--     notification_id INT AUTO_INCREMENT PRIMARY KEY,
--     user_id INT NOT NULL,
--     trigger_event TEXT, -- e.g., "User X liked your post"
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     is_seen BOOLEAN DEFAULT FALSE,
--     FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
-- );

-- -- 9. Admin Tools
-- CREATE TABLE Audit_Logs (
--     log_id INT AUTO_INCREMENT PRIMARY KEY,
--     admin_id INT, -- Can be NULL if system action, but usually admin
--     action_type VARCHAR(50),
--     target_table VARCHAR(50),
--     target_id INT,
--     details TEXT,
--     timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
--     -- FOREIGN KEY (admin_id) REFERENCES Users(user_id) -- Optional if we want to keep logs even if admin is deleted
-- );


-- -- ==========================================
-- -- VIEWS
-- -- ==========================================

-- -- Top 10 Most Watched Movies (by completion count in history/watchlist)
-- CREATE VIEW View_TopMovies_Watched AS
-- SELECT m.title, COUNT(w.id) as completion_count
-- FROM Movies m
-- JOIN Watchlist w ON m.movie_id = w.movie_id
-- WHERE w.status = 'completed'
-- GROUP BY m.movie_id
-- ORDER BY completion_count DESC
-- LIMIT 10;

-- -- Highest Rated Movies
-- CREATE VIEW View_TopMovies_Rated AS
-- SELECT title, average_rating
-- FROM Movies
-- ORDER BY average_rating DESC
-- LIMIT 10;

-- -- Most Active Users
-- CREATE VIEW View_ActiveUsers AS
-- SELECT u.name, 
--        (COUNT(DISTINCT r.review_id) + COUNT(DISTINCT d.post_id) + COUNT(DISTINCT c.comment_id)) as activity_score
-- FROM Users u
-- LEFT JOIN Reviews r ON u.user_id = r.user_id
-- LEFT JOIN Discussion_Posts d ON u.user_id = d.user_id
-- LEFT JOIN Post_Comments c ON u.user_id = c.user_id
-- GROUP BY u.user_id
-- ORDER BY activity_score DESC;


-- -- ==========================================
-- -- STORED PROCEDURES
-- -- ==========================================

-- DELIMITER //

-- -- Procedure to Update Average Rating of a Movie
-- CREATE PROCEDURE sp_UpdateMovieRating(IN p_movie_id INT)
-- BEGIN
--     DECLARE avg_r DECIMAL(3,2);
    
--     SELECT AVG(rating) INTO avg_r
--     FROM Reviews
--     WHERE movie_id = p_movie_id;
    
--     UPDATE Movies 
--     SET average_rating = IFNULL(avg_r, 0)
--     WHERE movie_id = p_movie_id;
-- END //

-- -- Procedure to Check Event Overlap (Helper for app)
-- -- Returns 1 if overlap exists, 0 otherwise
-- CREATE PROCEDURE sp_CheckEventOverlap(IN p_user_id INT, IN p_new_datetime DATETIME, OUT p_conflict INT)
-- BEGIN
--     SET p_conflict = 0;
    
--     IF EXISTS (
--         SELECT 1 FROM Events e
--         JOIN Event_Participants ep ON e.event_id = ep.event_id
--         WHERE ep.user_id = p_user_id 
--         AND TIMESTAMPDIFF(MINUTE, e.event_datetime, p_new_datetime) BETWEEN -120 AND 120 -- Assuming 2 hr events
--     ) OR EXISTS (
--         SELECT 1 FROM Events e
--         WHERE e.host_id = p_user_id
--         AND TIMESTAMPDIFF(MINUTE, e.event_datetime, p_new_datetime) BETWEEN -120 AND 120
--     ) THEN
--         SET p_conflict = 1;
--     END IF;
-- END //

-- DELIMITER ;


-- -- ==========================================
-- -- TRIGGERS
-- -- ==========================================

-- DELIMITER //

-- -- Trigger: Update Movie Rating after New Review
-- CREATE TRIGGER trg_AfterReviewInsert
-- AFTER INSERT ON Reviews
-- FOR EACH ROW
-- BEGIN
--     CALL sp_UpdateMovieRating(NEW.movie_id);
-- END //

-- CREATE TRIGGER trg_AfterReviewUpdate
-- AFTER UPDATE ON Reviews
-- FOR EACH ROW
-- BEGIN
--     CALL sp_UpdateMovieRating(NEW.movie_id);
-- END //

-- CREATE TRIGGER trg_AfterReviewDelete
-- AFTER DELETE ON Reviews
-- FOR EACH ROW
-- BEGIN
--     CALL sp_UpdateMovieRating(OLD.movie_id);
-- END //

-- -- Trigger: Log Completion in History when Watchlist status becomes 'completed'
-- CREATE TRIGGER trg_WatchlistUpdate_History
-- AFTER UPDATE ON Watchlist
-- FOR EACH ROW
-- BEGIN
--     IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
--         INSERT INTO AccessHistory (user_id, movie_id)
--         VALUES (NEW.user_id, NEW.movie_id);
        
--         -- Also update view count on movie
--         UPDATE Movies SET view_count = view_count + 1 WHERE movie_id = NEW.movie_id;
--     END IF;
-- END //

-- -- Trigger implementation for Audit Logs (Example: Admin Actions on Users)
-- -- Note: MySQL triggers don't know "who" executed the query easily without session variables.
-- -- We will simulate by checking if the user table is being modified, but for the requirement,
-- -- typically the Application Layer handles the "Admin ID" logging. 
-- -- However, we can log WHAT happened.

-- -- ==========================================
-- -- FUNCTIONS
-- -- ==========================================

-- -- Function for simulated recommendation score? 
-- -- MySQL UDFs are limited. We'll stick to Procedures or basic functions.
-- CREATE FUNCTION fn_CountUserReviews(p_user_id INT) RETURNS INT
-- DETERMINISTIC
-- READS SQL DATA
-- BEGIN
--     DECLARE cnt INT;
--     SELECT COUNT(*) INTO cnt FROM Reviews WHERE user_id = p_user_id;
--     RETURN cnt;
-- END //

-- DELIMITER ;

-- -- Seed Initial Admin
-- INSERT INTO Users (name, email, password, role) VALUES 
-- ('System Admin', 'admin@moviehub.com', '$2b$10$YourHashedPasswordHere', 'admin');
-- -- Note: Password needs to be hashed by bcrypt in Node.js first. 
-- -- I will maintain a script to seed data properly via Node.
















-- Database Schema for Movie Community Management System

DROP DATABASE IF EXISTS movie_community_db;
CREATE DATABASE movie_community_db;
USE movie_community_db;

-- 1. User Management Module
CREATE TABLE Users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('general', 'admin') DEFAULT 'general',
    favorite_genres TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Friendships (
    friendship_id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    status ENUM('pending', 'accepted', 'declined') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT unique_friendship UNIQUE (sender_id, receiver_id),
    CHECK (sender_id != receiver_id)
);

-- 2. Movies Module
CREATE TABLE Genres (
    genre_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

CREATE TABLE Movies (
    movie_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    synopsis TEXT,
    release_year INT,
    poster_url VARCHAR(255),
    average_rating DECIMAL(3, 2) DEFAULT 0.0,
    view_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE Movie_Genres (
    movie_id INT,
    genre_id INT,
    PRIMARY KEY (movie_id, genre_id),
    FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
    FOREIGN KEY (genre_id) REFERENCES Genres(genre_id) ON DELETE CASCADE
);

-- 3. Watchlist & History
CREATE TABLE Watchlist (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    status ENUM('to-watch', 'watching', 'completed') DEFAULT 'to-watch',
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
    CONSTRAINT unique_watchlist_entry UNIQUE (user_id, movie_id)
);

CREATE TABLE AccessHistory (
    history_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    completed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE
);

-- 4. Reviews & Discussion
CREATE TABLE Reviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    rating INT CHECK (rating BETWEEN 1 AND 10),
    review_text TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
    CONSTRAINT unique_review UNIQUE (user_id, movie_id)
);

CREATE TABLE Discussion_Posts (
    post_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    movie_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE
);

CREATE TABLE Post_Comments (
    comment_id INT AUTO_INCREMENT PRIMARY KEY,
    post_id INT NOT NULL,
    user_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES Discussion_Posts(post_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
);

CREATE TABLE Post_Likes (
    like_id INT AUTO_INCREMENT PRIMARY KEY,
    post_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (post_id) REFERENCES Discussion_Posts(post_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT unique_like UNIQUE (post_id, user_id)
);

-- 5. Events
CREATE TABLE Events (
    event_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    movie_id INT NOT NULL,
    host_id INT NOT NULL,
    description TEXT,
    event_datetime DATETIME NOT NULL,
    capacity INT DEFAULT 10,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (movie_id) REFERENCES Movies(movie_id) ON DELETE CASCADE,
    FOREIGN KEY (host_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    CHECK (capacity > 0)
);

CREATE TABLE Event_Participants (
    participation_id INT AUTO_INCREMENT PRIMARY KEY,
    event_id INT NOT NULL,
    user_id INT NOT NULL,
    status ENUM('joined', 'left') DEFAULT 'joined',
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES Events(event_id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    CONSTRAINT unique_participant UNIQUE (event_id, user_id)
);

-- 6. Chat & Notification
CREATE TABLE Messages (
    message_id INT AUTO_INCREMENT PRIMARY KEY,
    sender_id INT NOT NULL,
    receiver_id INT NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (sender_id) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES Users(user_id) ON DELETE CASCADE
);

CREATE TABLE Notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    trigger_event TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_seen BOOLEAN DEFAULT FALSE,
    FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE
);

-- 9. Admin Tools
CREATE TABLE Audit_Logs (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT,
    action_type VARCHAR(50),
    target_table VARCHAR(50),
    target_id INT,
    details TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- VIEWS
-- ==========================================

CREATE VIEW View_TopMovies_Watched AS
SELECT m.title, COUNT(w.id) AS completion_count
FROM Movies m
JOIN Watchlist w ON m.movie_id = w.movie_id
WHERE w.status = 'completed'
GROUP BY m.movie_id
ORDER BY completion_count DESC
LIMIT 10;

CREATE VIEW View_TopMovies_Rated AS
SELECT title, average_rating
FROM Movies
ORDER BY average_rating DESC
LIMIT 10;

CREATE VIEW View_ActiveUsers AS
SELECT u.name,
       (COUNT(DISTINCT r.review_id) +
        COUNT(DISTINCT d.post_id) +
        COUNT(DISTINCT c.comment_id)) AS activity_score
FROM Users u
LEFT JOIN Reviews r ON u.user_id = r.user_id
LEFT JOIN Discussion_Posts d ON u.user_id = d.user_id
LEFT JOIN Post_Comments c ON u.user_id = c.user_id
GROUP BY u.user_id
ORDER BY activity_score DESC;

-- ==========================================
-- STORED PROCEDURES
-- ==========================================

CREATE PROCEDURE sp_UpdateMovieRating(IN p_movie_id INT)
BEGIN
    DECLARE avg_r DECIMAL(3,2);

    SELECT AVG(rating) INTO avg_r
    FROM Reviews
    WHERE movie_id = p_movie_id;

    UPDATE Movies
    SET average_rating = IFNULL(avg_r, 0)
    WHERE movie_id = p_movie_id;
END;

CREATE PROCEDURE sp_CheckEventOverlap(IN p_user_id INT, IN p_new_datetime DATETIME, OUT p_conflict INT)
BEGIN
    SET p_conflict = 0;

    IF EXISTS (
        SELECT 1 FROM Events e
        JOIN Event_Participants ep ON e.event_id = ep.event_id
        WHERE ep.user_id = p_user_id
        AND TIMESTAMPDIFF(MINUTE, e.event_datetime, p_new_datetime) BETWEEN -120 AND 120
    ) OR EXISTS (
        SELECT 1 FROM Events e
        WHERE e.host_id = p_user_id
        AND TIMESTAMPDIFF(MINUTE, e.event_datetime, p_new_datetime) BETWEEN -120 AND 120
    ) THEN
        SET p_conflict = 1;
    END IF;
END;

-- ==========================================
-- TRIGGERS
-- ==========================================

CREATE TRIGGER trg_AfterReviewInsert
AFTER INSERT ON Reviews
FOR EACH ROW
BEGIN
    CALL sp_UpdateMovieRating(NEW.movie_id);
END;

CREATE TRIGGER trg_AfterReviewUpdate
AFTER UPDATE ON Reviews
FOR EACH ROW
BEGIN
    CALL sp_UpdateMovieRating(NEW.movie_id);
END;

CREATE TRIGGER trg_AfterReviewDelete
AFTER DELETE ON Reviews
FOR EACH ROW
BEGIN
    CALL sp_UpdateMovieRating(OLD.movie_id);
END;

CREATE TRIGGER trg_WatchlistUpdate_History
AFTER UPDATE ON Watchlist
FOR EACH ROW
BEGIN
    IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
        INSERT INTO AccessHistory (user_id, movie_id)
        VALUES (NEW.user_id, NEW.movie_id);

        UPDATE Movies SET view_count = view_count + 1
        WHERE movie_id = NEW.movie_id;
    END IF;
END;

-- ==========================================
-- FUNCTION
-- ==========================================

CREATE FUNCTION fn_CountUserReviews(p_user_id INT)
RETURNS INT
DETERMINISTIC
READS SQL DATA
BEGIN
    DECLARE cnt INT;
    SELECT COUNT(*) INTO cnt FROM Reviews WHERE user_id = p_user_id;
    RETURN cnt;
END;

-- Seed Initial Admin
INSERT INTO Users (name, email, password, role)
VALUES ('System Admin', 'admin@moviehub.com', '$2b$10$YourHashedPasswordHere', 'admin');
