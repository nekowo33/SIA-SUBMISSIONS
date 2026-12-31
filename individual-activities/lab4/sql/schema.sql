-- SIA 101 Laboratory Activity 4
-- Full-Stack Integration with Database, Pub/Sub, and Admin User Management
-- Safe to re-run on a fresh lab database: this drops only role_login_db.

DROP DATABASE IF EXISTS role_login_db;
CREATE DATABASE role_login_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE role_login_db;

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'staff', 'user') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE login_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  login_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_login_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_login_time (login_time)
);

CREATE TABLE announcements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  message TEXT NOT NULL,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_announcement_author
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- The public registration endpoint always creates role='user'.
-- After registering the first administrator, promote that account directly:
-- UPDATE users SET role = 'admin' WHERE email = 'admin@lab.com';

-- Optional read-only view used by GET /api/login-logs.
CREATE OR REPLACE VIEW login_activity AS
SELECT l.id, l.user_id, u.name, u.email, u.role, l.login_time
FROM login_logs l
JOIN users u ON u.id = l.user_id;
