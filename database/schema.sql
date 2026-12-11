
-- =====================================================
-- GITIFY DATABASE SCHEMA
-- DBMS: PostgreSQL 17
-- Project: Gitify - GitHub Activity Analytics
-- =====================================================

BEGIN;

-- 1. GitHub users
CREATE TABLE IF NOT EXISTS github_users (
    github_user_id BIGINT PRIMARY KEY,
    username VARCHAR(100) NOT NULL UNIQUE,
    display_name VARCHAR(255),
    avatar_url TEXT,
    profile_location VARCHAR(255),
    github_joined_at TIMESTAMPTZ,
    followers INTEGER NOT NULL DEFAULT 0 CHECK (followers >= 0),
    following INTEGER NOT NULL DEFAULT 0 CHECK (following >= 0),
    public_repos INTEGER NOT NULL DEFAULT 0 CHECK (public_repos >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Programming languages
CREATE TABLE IF NOT EXISTS languages (
    language_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    language_name VARCHAR(100) NOT NULL UNIQUE
);

-- 3. Repositories
CREATE TABLE IF NOT EXISTS repositories (
    github_repo_id BIGINT PRIMARY KEY,
    github_user_id BIGINT NOT NULL,
    repository_name VARCHAR(255) NOT NULL,
    full_name VARCHAR(512) NOT NULL UNIQUE,
    description TEXT,
    html_url TEXT,
    is_private BOOLEAN NOT NULL DEFAULT FALSE,
    stars_count INTEGER NOT NULL DEFAULT 0 CHECK (stars_count >= 0),
    forks_count INTEGER NOT NULL DEFAULT 0 CHECK (forks_count >= 0),
    primary_language_id BIGINT,
    github_created_at TIMESTAMPTZ,
    github_updated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_repository_user
        FOREIGN KEY (github_user_id)
        REFERENCES github_users(github_user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_repository_language
        FOREIGN KEY (primary_language_id)
        REFERENCES languages(language_id)
        ON DELETE SET NULL
);

-- 4. Collection runs
CREATE TABLE IF NOT EXISTS collection_runs (
    run_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    github_user_id BIGINT NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    collection_status VARCHAR(20) NOT NULL DEFAULT 'running',
    error_message TEXT,
    collection_year SMALLINT,

    CONSTRAINT fk_run_user
        FOREIGN KEY (github_user_id)
        REFERENCES github_users(github_user_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_collection_status
        CHECK (
            collection_status IN ('running', 'completed', 'failed')
        ),

    CONSTRAINT chk_collection_dates
        CHECK (
            completed_at IS NULL OR completed_at >= started_at
        )
);

-- 5. Repositories included in each collection
CREATE TABLE IF NOT EXISTS collection_run_repositories (
    run_id BIGINT NOT NULL,
    github_repo_id BIGINT NOT NULL,
    commits_fetched INTEGER NOT NULL DEFAULT 0
        CHECK (commits_fetched >= 0),

    PRIMARY KEY (run_id, github_repo_id),

    CONSTRAINT fk_run_repository_run
        FOREIGN KEY (run_id)
        REFERENCES collection_runs(run_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_run_repository_repo
        FOREIGN KEY (github_repo_id)
        REFERENCES repositories(github_repo_id)
        ON DELETE CASCADE
);

-- 6. Individual GitHub commits
CREATE TABLE IF NOT EXISTS commits (
    github_repo_id BIGINT NOT NULL,
    commit_sha VARCHAR(64) NOT NULL,
    author_login VARCHAR(100),
    author_date TIMESTAMPTZ,
    commit_message TEXT,
    commit_url TEXT,

    PRIMARY KEY (github_repo_id, commit_sha),

    CONSTRAINT fk_commit_repository
        FOREIGN KEY (github_repo_id)
        REFERENCES repositories(github_repo_id)
        ON DELETE CASCADE
);

-- 7. Link commits to collection runs
CREATE TABLE IF NOT EXISTS collection_run_commits (
    run_id BIGINT NOT NULL,
    github_repo_id BIGINT NOT NULL,
    commit_sha VARCHAR(64) NOT NULL,

    PRIMARY KEY (run_id, github_repo_id, commit_sha),

    CONSTRAINT fk_run_commit_repository
        FOREIGN KEY (run_id, github_repo_id)
        REFERENCES collection_run_repositories(run_id, github_repo_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_run_commit
        FOREIGN KEY (github_repo_id, commit_sha)
        REFERENCES commits(github_repo_id, commit_sha)
        ON DELETE CASCADE
);

-- 8. Summary metrics for each collection
CREATE TABLE IF NOT EXISTS collection_run_metrics (
    run_id BIGINT PRIMARY KEY,
    total_commits INTEGER NOT NULL DEFAULT 0 CHECK (total_commits >= 0),
    total_repositories INTEGER NOT NULL DEFAULT 0 CHECK (total_repositories >= 0),
    total_pull_requests INTEGER NOT NULL DEFAULT 0 CHECK (total_pull_requests >= 0),
    total_issues INTEGER NOT NULL DEFAULT 0 CHECK (total_issues >= 0),
    total_stars INTEGER NOT NULL DEFAULT 0 CHECK (total_stars >= 0),
    estimated_longest_streak INTEGER NOT NULL DEFAULT 0
        CHECK (estimated_longest_streak >= 0),
    most_active_hour SMALLINT
        CHECK (most_active_hour BETWEEN 0 AND 23),

    CONSTRAINT fk_metrics_run
        FOREIGN KEY (run_id)
        REFERENCES collection_runs(run_id)
        ON DELETE CASCADE
);

-- 9. Monthly commit activity
CREATE TABLE IF NOT EXISTS monthly_commit_activity (
    run_id BIGINT NOT NULL,
    month_number SMALLINT NOT NULL
        CHECK (month_number BETWEEN 1 AND 12),
    commit_count INTEGER NOT NULL DEFAULT 0
        CHECK (commit_count >= 0),

    PRIMARY KEY (run_id, month_number),

    CONSTRAINT fk_monthly_activity_run
        FOREIGN KEY (run_id)
        REFERENCES collection_runs(run_id)
        ON DELETE CASCADE
);

-- 10. Hourly commit activity
CREATE TABLE IF NOT EXISTS hourly_commit_activity (
    run_id BIGINT NOT NULL,
    hour_number SMALLINT NOT NULL
        CHECK (hour_number BETWEEN 0 AND 23),
    commit_count INTEGER NOT NULL DEFAULT 0
        CHECK (commit_count >= 0),

    PRIMARY KEY (run_id, hour_number),

    CONSTRAINT fk_hourly_activity_run
        FOREIGN KEY (run_id)
        REFERENCES collection_runs(run_id)
        ON DELETE CASCADE
);

-- Indexes for common lookups and analytics
CREATE INDEX IF NOT EXISTS idx_repositories_user
    ON repositories(github_user_id);

CREATE INDEX IF NOT EXISTS idx_repositories_language
    ON repositories(primary_language_id);

CREATE INDEX IF NOT EXISTS idx_commits_date
    ON commits(author_date);

CREATE INDEX IF NOT EXISTS idx_commits_author
    ON commits(author_login);

CREATE INDEX IF NOT EXISTS idx_collection_runs_user_date
    ON collection_runs(github_user_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_collection_runs_status
    ON collection_runs(collection_status);

COMMIT;
