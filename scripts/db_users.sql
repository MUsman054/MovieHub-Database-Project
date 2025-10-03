-- Script to Implement User Roles and Privileges (Requirement)

-- Create the App User (General usage by the Node.js app)
-- Ideally, we use one DB user for the app, but if you need to demonstrate separating roles:

-- 1. Create Users
CREATE USER IF NOT EXISTS 'admin_user'@'localhost' IDENTIFIED BY 'admin123';
CREATE USER IF NOT EXISTS 'general_user'@'localhost' IDENTIFIED BY 'user123';

-- 2. Grant Admin Privileges (All Access)
GRANT ALL PRIVILEGES ON movie_community_db.* TO 'admin_user'@'localhost';

-- 3. Grant General User Privileges (Restricted)
-- Can View Movies, Reviews, etc.
GRANT SELECT ON movie_community_db.Movies TO 'general_user'@'localhost';
GRANT SELECT ON movie_community_db.Reviews TO 'general_user'@'localhost';
GRANT SELECT ON movie_community_db.Discussion_Posts TO 'general_user'@'localhost';

-- Can Insert/Update their own data (This is usually row-level, which SQL GRANT doesn't support easily without views/procedures)
-- So we grant Insert/Update on specific tables
GRANT INSERT, UPDATE, DELETE ON movie_community_db.Watchlist TO 'general_user'@'localhost';
GRANT INSERT, UPDATE, DELETE ON movie_community_db.Reviews TO 'general_user'@'localhost';
GRANT INSERT, UPDATE, DELETE ON movie_community_db.Discussion_Posts TO 'general_user'@'localhost';
GRANT INSERT, UPDATE, DELETE ON movie_community_db.Post_Comments TO 'general_user'@'localhost';
GRANT INSERT, UPDATE, DELETE ON movie_community_db.Messages TO 'general_user'@'localhost';

-- Revoke dangerous privileges just in case
REVOKE DROP, ALTER ON movie_community_db.* FROM 'general_user'@'localhost';

FLUSH PRIVILEGES;
