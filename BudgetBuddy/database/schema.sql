-- =============================================================
-- Budget Buddy - MySQL Database Schema
-- Your friendly student money companion
-- =============================================================

CREATE DATABASE IF NOT EXISTS budget_buddy
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE budget_buddy;

-- 1. Users table: stores registered college student accounts
CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    college VARCHAR(150) NOT NULL,
    course VARCHAR(100) NOT NULL,
    year VARCHAR(30) NOT NULL,
    two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    two_factor_method VARCHAR(20) NOT NULL DEFAULT 'email',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. User preferences table: stores theme, currency, and alert settings
CREATE TABLE IF NOT EXISTS user_preferences (
    pref_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    currency VARCHAR(10) NOT NULL DEFAULT '₹',
    month_start_day INT NOT NULL DEFAULT 1,
    budget_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    alert_threshold INT NOT NULL DEFAULT 80,
    payment_reminders BOOLEAN NOT NULL DEFAULT TRUE,
    theme VARCHAR(20) NOT NULL DEFAULT 'system',
    CONSTRAINT fk_pref_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 3. Plans table: stores monthly income target per user per YYYY-MM month
CREATE TABLE IF NOT EXISTS plans (
    plan_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    month VARCHAR(7) NOT NULL,
    income DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_plan_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT uq_plan_user_month UNIQUE (user_id, month)
);

-- 4. Budgets table: stores category limits linked to a monthly plan
CREATE TABLE IF NOT EXISTS budgets (
    budget_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    plan_id BIGINT NOT NULL,
    category VARCHAR(50) NOT NULL,
    limit_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_budget_plan FOREIGN KEY (plan_id) REFERENCES plans(plan_id) ON DELETE CASCADE,
    CONSTRAINT uq_budget_plan_cat UNIQUE (plan_id, category)
);

-- 5. Expenses table: stores individual student spending records
CREATE TABLE IF NOT EXISTS expenses (
    expense_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    category VARCHAR(50) NOT NULL,
    expense_date DATE NOT NULL,
    note VARCHAR(255) DEFAULT '',
    CONSTRAINT fk_expense_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_expenses_user_date (user_id, expense_date),
    INDEX idx_expenses_user_cat (user_id, category)
);

-- 6. Reminders table: stores upcoming bills and recurring student payments
CREATE TABLE IF NOT EXISTS reminders (
    reminder_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    due_date DATE NOT NULL,
    category VARCHAR(50) NOT NULL,
    repeat_type VARCHAR(20) NOT NULL DEFAULT 'none',
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    CONSTRAINT fk_reminder_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_reminders_user_due (user_id, due_date)
);

-- =============================================================
-- Default Seed Data (Demo Login: student@budgetbuddy.edu / password123)
-- =============================================================
INSERT IGNORE INTO users (user_id, name, email, password_hash, college, course, year)
VALUES (
    1,
    'Aarav Sharma',
    'student@budgetbuddy.edu',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'GLA University',
    'B.Tech CSE',
    '3rd Year'
);

INSERT IGNORE INTO user_preferences (user_id, currency, month_start_day, budget_alerts, alert_threshold, payment_reminders, theme)
VALUES (1, '₹', 1, TRUE, 80, TRUE, 'system');

INSERT IGNORE INTO plans (plan_id, user_id, month, income)
VALUES (1, 1, DATE_FORMAT(CURDATE(), '%Y-%m'), 15000.00);

INSERT IGNORE INTO budgets (plan_id, category, limit_amount) VALUES
    (1, 'Food', 4000.00),
    (1, 'Travel', 1500.00),
    (1, 'Rent', 5000.00),
    (1, 'Study', 1500.00),
    (1, 'Entertainment', 1500.00),
    (1, 'Other', 1500.00);

INSERT INTO expenses (user_id, amount, category, expense_date, note)
SELECT 1, 5000.00, 'Rent', DATE_FORMAT(CURDATE(), '%Y-%m-02'), 'Hostel room rent'
WHERE NOT EXISTS (SELECT 1 FROM expenses WHERE user_id = 1);

INSERT INTO expenses (user_id, amount, category, expense_date, note)
SELECT 1, 1850.00, 'Food', DATE_FORMAT(CURDATE(), '%Y-%m-04'), 'College mess & canteen pass'
WHERE (SELECT COUNT(*) FROM expenses WHERE user_id = 1) < 2;

INSERT INTO expenses (user_id, amount, category, expense_date, note)
SELECT 1, 620.00, 'Travel', DATE_FORMAT(CURDATE(), '%Y-%m-05'), 'Metro smart card recharge'
WHERE (SELECT COUNT(*) FROM expenses WHERE user_id = 1) < 3;

INSERT INTO expenses (user_id, amount, category, expense_date, note)
SELECT 1, 1650.00, 'Study', DATE_FORMAT(CURDATE(), '%Y-%m-06'), 'Textbooks & lab notes'
WHERE (SELECT COUNT(*) FROM expenses WHERE user_id = 1) < 4;

INSERT INTO reminders (user_id, title, amount, due_date, category, repeat_type, status)
SELECT 1, 'Library Late Book Fine', 150.00, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Study', 'none', 'PENDING'
WHERE NOT EXISTS (SELECT 1 FROM reminders WHERE user_id = 1);

INSERT INTO reminders (user_id, title, amount, due_date, category, repeat_type, status)
SELECT 1, 'Hostel Wi-Fi Recharge', 599.00, DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'Other', 'monthly', 'PENDING'
WHERE (SELECT COUNT(*) FROM reminders WHERE user_id = 1) < 2;

INSERT INTO reminders (user_id, title, amount, due_date, category, repeat_type, status)
SELECT 1, 'Next Month Hostel Rent', 5000.00, DATE_ADD(CURDATE(), INTERVAL 12 DAY), 'Rent', 'monthly', 'PENDING'
WHERE (SELECT COUNT(*) FROM reminders WHERE user_id = 1) < 3;

-- 7. Split expenses table: stores shared group bills for college students
CREATE TABLE IF NOT EXISTS split_expenses (
    split_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    title VARCHAR(150) NOT NULL,
    total_amount DECIMAL(12, 2) NOT NULL,
    category VARCHAR(50) NOT NULL,
    split_date DATE NOT NULL,
    paid_by VARCHAR(100) NOT NULL DEFAULT 'Me',
    CONSTRAINT fk_split_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_splits_user_date (user_id, split_date)
);

-- 8. Split participants table: stores each person's share and settlement status
CREATE TABLE IF NOT EXISTS split_participants (
    participant_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    split_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    share_amount DECIMAL(12, 2) NOT NULL,
    settled BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_split_part_split FOREIGN KEY (split_id) REFERENCES split_expenses(split_id) ON DELETE CASCADE
);

INSERT IGNORE INTO split_expenses (split_id, user_id, title, total_amount, category, split_date, paid_by)
VALUES (1, 1, 'Hostel Pizza Night', 1200.00, 'Food', CURDATE(), 'Me');

INSERT INTO split_participants (split_id, name, share_amount, settled)
SELECT 1, 'Me', 400.00, TRUE WHERE NOT EXISTS (SELECT 1 FROM split_participants WHERE split_id = 1);
INSERT INTO split_participants (split_id, name, share_amount, settled)
SELECT 1, 'Rohan', 400.00, FALSE WHERE (SELECT COUNT(*) FROM split_participants WHERE split_id = 1) < 2;
INSERT INTO split_participants (split_id, name, share_amount, settled)
SELECT 1, 'Priya', 400.00, TRUE WHERE (SELECT COUNT(*) FROM split_participants WHERE split_id = 1) < 3;

-- 9. Support tickets table: stores student Contact Us requests
CREATE TABLE IF NOT EXISTS support_tickets (
    ticket_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    subject VARCHAR(160) NOT NULL,
    category VARCHAR(60) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Submitted',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_support_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);


