-- ============================================================
-- GitHub Profile Analyzer — Database Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS github_analyzer
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE github_analyzer;

-- ------------------------------------------------------------
-- Table: profiles
-- Stores core GitHub user data and high-level stats
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id                  INT             NOT NULL AUTO_INCREMENT,
  github_id           BIGINT          NOT NULL,
  username            VARCHAR(100)    NOT NULL,
  name                VARCHAR(200)    DEFAULT NULL,
  bio                 TEXT            DEFAULT NULL,
  avatar_url          VARCHAR(500)    DEFAULT NULL,
  location            VARCHAR(200)    DEFAULT NULL,
  company             VARCHAR(200)    DEFAULT NULL,
  blog                VARCHAR(500)    DEFAULT NULL,
  email               VARCHAR(200)    DEFAULT NULL,
  twitter_username    VARCHAR(100)    DEFAULT NULL,
  public_repos        INT             NOT NULL DEFAULT 0,
  public_gists        INT             NOT NULL DEFAULT 0,
  followers           INT             NOT NULL DEFAULT 0,
  following           INT             NOT NULL DEFAULT 0,
  hireable            TINYINT(1)      DEFAULT NULL,
  account_type        VARCHAR(20)     NOT NULL DEFAULT 'User',
  -- Computed engagement score (followers / max(public_repos,1) * 10)
  engagement_score    DECIMAL(10, 2)  DEFAULT 0.00,
  -- Profile completeness 0–100 (bio, location, company, blog, email present)
  profile_completeness INT            DEFAULT 0,
  created_at_github   DATETIME        DEFAULT NULL,
  updated_at_github   DATETIME        DEFAULT NULL,
  analyzed_at         DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_github_id   (github_id),
  UNIQUE KEY uq_username    (username),
  INDEX idx_followers       (followers),
  INDEX idx_public_repos    (public_repos),
  INDEX idx_analyzed_at     (analyzed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Table: repo_insights
-- Per-profile aggregated repository analytics
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS repo_insights (
  id                        INT             NOT NULL AUTO_INCREMENT,
  profile_id                INT             NOT NULL,
  top_language              VARCHAR(100)    DEFAULT NULL,
  languages_used            JSON            DEFAULT NULL,
  total_stars               INT             NOT NULL DEFAULT 0,
  total_forks               INT             NOT NULL DEFAULT 0,
  total_watchers            INT             NOT NULL DEFAULT 0,
  avg_stars_per_repo        DECIMAL(10, 2)  DEFAULT 0.00,
  most_starred_repo         VARCHAR(200)    DEFAULT NULL,
  most_starred_repo_stars   INT             NOT NULL DEFAULT 0,
  most_starred_repo_url     VARCHAR(500)    DEFAULT NULL,
  most_forked_repo          VARCHAR(200)    DEFAULT NULL,
  most_forked_repo_forks    INT             NOT NULL DEFAULT 0,
  most_forked_repo_url      VARCHAR(500)    DEFAULT NULL,
  repos_with_topics         INT             NOT NULL DEFAULT 0,
  repos_with_description    INT             NOT NULL DEFAULT 0,
  archived_repos            INT             NOT NULL DEFAULT 0,
  forked_repos              INT             NOT NULL DEFAULT 0,
  original_repos            INT             NOT NULL DEFAULT 0,
  avg_repo_age_days         INT             NOT NULL DEFAULT 0,
  -- Repo with most recent activity
  most_recently_updated_repo VARCHAR(200)   DEFAULT NULL,
  analyzed_at               DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  UNIQUE KEY uq_profile_id  (profile_id),
  CONSTRAINT fk_repo_profile
    FOREIGN KEY (profile_id) REFERENCES profiles (id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- View: profile_summary
-- Convenient join of profiles + repo_insights
-- ------------------------------------------------------------
CREATE OR REPLACE VIEW profile_summary AS
SELECT
  p.id,
  p.username,
  p.name,
  p.bio,
  p.avatar_url,
  p.location,
  p.company,
  p.public_repos,
  p.followers,
  p.following,
  p.account_type,
  p.engagement_score,
  p.profile_completeness,
  r.top_language,
  r.total_stars,
  r.total_forks,
  r.avg_stars_per_repo,
  r.most_starred_repo,
  r.most_starred_repo_stars,
  r.original_repos,
  r.forked_repos,
  p.analyzed_at
FROM profiles p
LEFT JOIN repo_insights r ON r.profile_id = p.id;
