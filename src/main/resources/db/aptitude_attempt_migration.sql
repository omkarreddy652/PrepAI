-- Task 5.2: Additive, idempotent migration for Aptitude attempt lifecycle and one-result-per-attempt integrity.
-- Preserves all existing aptitude_tests, aptitude_questions, and aptitude_test_results records.

CREATE TABLE IF NOT EXISTS aptitude_attempts (
    attempt_id VARCHAR(36) NOT NULL,
    test_id INT NOT NULL,
    user_id INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
    started_at DATETIME(6) NOT NULL,
    expires_at DATETIME(6) NOT NULL,
    submitted_at DATETIME(6) NULL,
    timed_out TINYINT(1) NOT NULL DEFAULT 0,
    PRIMARY KEY (attempt_id),
    KEY idx_aptitude_attempts_user_test_status (user_id, test_id, status),
    KEY idx_aptitude_attempts_user_started (user_id, started_at),
    CONSTRAINT fk_aptitude_attempt_test FOREIGN KEY (test_id) REFERENCES aptitude_tests (test_id),
    CONSTRAINT fk_aptitude_attempt_user FOREIGN KEY (user_id) REFERENCES users (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

SET @col_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'aptitude_test_results'
      AND COLUMN_NAME = 'attempt_id'
);

SET @add_col_sql := IF(
    @col_exists = 0,
    'ALTER TABLE aptitude_test_results ADD COLUMN attempt_id VARCHAR(36) NULL',
    'SELECT 1'
);
PREPARE stmt_add_col FROM @add_col_sql;
EXECUTE stmt_add_col;
DEALLOCATE PREPARE stmt_add_col;

SET @uk_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'aptitude_test_results'
      AND INDEX_NAME = 'uk_aptitude_result_attempt'
);

SET @add_uk_sql := IF(
    @uk_exists = 0,
    'ALTER TABLE aptitude_test_results ADD CONSTRAINT uk_aptitude_result_attempt UNIQUE (attempt_id)',
    'SELECT 1'
);
PREPARE stmt_add_uk FROM @add_uk_sql;
EXECUTE stmt_add_uk;
DEALLOCATE PREPARE stmt_add_uk;

SET @fk_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'aptitude_test_results'
      AND CONSTRAINT_NAME = 'fk_aptitude_result_attempt'
      AND CONSTRAINT_TYPE = 'FOREIGN KEY'
);

SET @add_fk_sql := IF(
    @fk_exists = 0,
    'ALTER TABLE aptitude_test_results ADD CONSTRAINT fk_aptitude_result_attempt FOREIGN KEY (attempt_id) REFERENCES aptitude_attempts (attempt_id)',
    'SELECT 1'
);
PREPARE stmt_add_fk FROM @add_fk_sql;
EXECUTE stmt_add_fk;
DEALLOCATE PREPARE stmt_add_fk;
