-- ============================================================
-- GitHub Profile Analyzer — Sample Data Dump
-- Database: durvab (or github_analyzer)
-- Generated: 2026-06-02
--
-- Usage:
--   mysql -u root -p durvab < database/seed_data.sql
--   OR paste into MySQL Workbench / DBeaver
-- ============================================================

USE durvab;

-- Disable FK checks during insert for clean loading
SET FOREIGN_KEY_CHECKS = 0;

-- Clear existing data (optional — comment out if you want to APPEND)
TRUNCATE TABLE repo_insights;
TRUNCATE TABLE profiles;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- TABLE: profiles  (8 well-known GitHub users)
-- ============================================================
INSERT INTO profiles (
  github_id, username, name, bio, avatar_url,
  location, company, blog, email, twitter_username,
  public_repos, public_gists, followers, following,
  hireable, account_type, engagement_score, profile_completeness,
  created_at_github, updated_at_github, analyzed_at
) VALUES

-- 1. octocat
(583231, 'octocat', 'The Octocat', NULL,
 'https://avatars.githubusercontent.com/u/583231?v=4',
 'San Francisco', '@github', 'https://github.blog',
 'octocat@github.com', NULL,
 8, 8, 22834, 9, NULL, 'User', 2854.25, 71,
 '2011-01-25 18:44:36', '2026-05-22 11:38:32', '2026-06-02 18:00:00'),

-- 2. torvalds (Linus Torvalds)
(1024025, 'torvalds', 'Linus Torvalds',
 'Creator of Linux and Git',
 'https://avatars.githubusercontent.com/u/1024025?v=4',
 'Portland, OR', 'Linux Foundation', 'https://kernel.org',
 NULL, NULL,
 8, 0, 234000, 0, NULL, 'User', 29250.00, 57,
 '2011-09-04 21:56:23', '2026-05-30 08:12:45', '2026-06-02 18:00:00'),

-- 3. gaearon (Dan Abramov — React core team)
(810438, 'gaearon', 'Dan Abramov',
 'Working on @reactjs. Co-author of Redux and Create React App.',
 'https://avatars.githubusercontent.com/u/810438?v=4',
 NULL, '@meta', 'https://overreacted.io',
 NULL, 'dan_abramov',
 248, 48, 92000, 171, NULL, 'User', 371.00, 71,
 '2011-05-25 18:12:00', '2026-05-28 14:33:10', '2026-06-02 18:00:00'),

-- 4. sindresorhus
(170270, 'sindresorhus', 'Sindre Sorhus',
 'Full-Time Open-Sourcerer. Maker of many npm packages & apps. Node.js, Swift, AI.',
 'https://avatars.githubusercontent.com/u/170270?v=4',
 'Thailand', NULL, 'https://sindresorhus.com',
 NULL, 'sindresorhus',
 1224, 98, 77000, 0, NULL, 'User', 62.91, 71,
 '2010-04-10 22:31:38', '2026-06-01 09:44:12', '2026-06-02 18:00:00'),

-- 5. tj (TJ Holowaychuk — Express.js creator)
(25254, 'tj', 'TJ Holowaychuk',
 'Co-founder at Apex, creator of Express, Koa, Mocha, Stylus, and many more.',
 'https://avatars.githubusercontent.com/u/25254?v=4',
 'Victoria, Canada', 'Apex', 'https://apex.sh',
 NULL, 'tjholowaychuk',
 296, 42, 23500, 136, NULL, 'User', 79.39, 71,
 '2008-12-08 10:15:00', '2026-04-12 16:20:33', '2026-06-02 18:00:00'),

-- 6. yyx990803 (Evan You — Vue.js creator)
(499550, 'yyx990803', 'Evan You',
 'Creator of @vuejs and @vitejs.',
 'https://avatars.githubusercontent.com/u/499550?v=4',
 'Singapore', '@vuejs @vitejs', 'https://evanyou.me',
 NULL, 'youyuxi',
 68, 10, 92000, 86, NULL, 'User', 1352.94, 86,
 '2010-10-28 14:28:55', '2026-05-31 11:08:22', '2026-06-02 18:00:00'),

-- 7. addyosmani (Addy Osmani — Chrome DevTools)
(110953, 'addyosmani', 'Addy Osmani',
 'Engineering Manager at Google working on Chrome & Web Platform.',
 'https://avatars.githubusercontent.com/u/110953?v=4',
 'California', 'Google', 'https://addyosmani.com',
 'addy.osmani@gmail.com', 'addyosmani',
 320, 35, 19800, 1879, NULL, 'User', 61.88, 100,
 '2009-08-31 05:15:44', '2026-05-20 07:55:30', '2026-06-02 18:00:00'),

-- 8. microsoft (Organization account)
(6154722, 'microsoft', 'Microsoft',
 'Open source projects and samples from Microsoft',
 'https://avatars.githubusercontent.com/u/6154722?v=4',
 'Redmond, Washington', 'Microsoft', 'https://opensource.microsoft.com',
 'opensource@microsoft.com', 'Microsoft',
 4862, 0, 56200, 0, NULL, 'Organization', 11.56, 100,
 '2013-02-07 07:09:11', '2026-06-01 15:30:00', '2026-06-02 18:00:00');


-- ============================================================
-- TABLE: repo_insights  (one row per profile, FK = profiles.id)
-- ============================================================
INSERT INTO repo_insights (
  profile_id,
  top_language, languages_used,
  total_stars, total_forks, total_watchers,
  avg_stars_per_repo,
  most_starred_repo, most_starred_repo_stars, most_starred_repo_url,
  most_forked_repo,  most_forked_repo_forks,  most_forked_repo_url,
  repos_with_topics, repos_with_description,
  archived_repos, forked_repos, original_repos,
  avg_repo_age_days, most_recently_updated_repo,
  analyzed_at
) VALUES

-- 1. octocat
(1,
 'HTML', '{"CSS": 1, "HTML": 1, "Ruby": 1}',
 21503, 164995, 21503, 2687.88,
 'Spoon-Knife', 13839, 'https://github.com/octocat/Spoon-Knife',
 'Spoon-Knife', 157429, 'https://github.com/octocat/Spoon-Knife',
 0, 6, 0, 2, 6, 4339, 'Spoon-Knife', '2026-06-02 18:00:00'),

-- 2. torvalds
(2,
 'C', '{"C": 5, "Shell": 2, "Perl": 1}',
 241000, 68000, 241000, 30125.00,
 'linux', 198000, 'https://github.com/torvalds/linux',
 'linux', 62000,  'https://github.com/torvalds/linux',
 0, 7, 0, 0, 8, 4800, 'linux', '2026-06-02 18:00:00'),

-- 3. gaearon
(3,
 'JavaScript', '{"JavaScript": 142, "TypeScript": 55, "CSS": 18, "HTML": 15, "Python": 8, "Shell": 6, "Rust": 4}',
 152000, 31400, 152000, 612.90,
 'redux', 60800, 'https://github.com/reduxjs/redux',
 'create-react-app', 24600, 'https://github.com/facebook/create-react-app',
 98, 201, 12, 44, 204, 2800, 'react', '2026-06-02 18:00:00'),

-- 4. sindresorhus
(4,
 'JavaScript', '{"JavaScript": 680, "TypeScript": 310, "Swift": 98, "Shell": 72, "Python": 34, "CSS": 18, "Go": 12}',
 198000, 18700, 198000, 161.77,
 'awesome', 340000, 'https://github.com/sindresorhus/awesome',
 'awesome', 28900,  'https://github.com/sindresorhus/awesome',
 512, 1100, 18, 24, 1200, 3200, 'execa', '2026-06-02 18:00:00'),

-- 5. tj
(5,
 'Go', '{"Go": 120, "JavaScript": 98, "CoffeeScript": 30, "Shell": 18, "C": 10, "TypeScript": 8, "Ruby": 12}',
 88000, 14200, 88000, 297.30,
 'commander.js', 24100, 'https://github.com/tj/commander.js',
 'commander.js', 9800,  'https://github.com/tj/commander.js',
 82, 240, 44, 18, 278, 4100, 'commander.js', '2026-06-02 18:00:00'),

-- 6. yyx990803
(6,
 'TypeScript', '{"TypeScript": 28, "JavaScript": 18, "Vue": 10, "HTML": 5, "CSS": 4, "Shell": 3}',
 261000, 42000, 261000, 3838.24,
 'vue', 208000, 'https://github.com/vuejs/vue',
 'vue', 32000,  'https://github.com/vuejs/vue',
 30, 62, 2, 8, 60, 3500, 'vite', '2026-06-02 18:00:00'),

-- 7. addyosmani
(7,
 'JavaScript', '{"JavaScript": 188, "HTML": 62, "CSS": 42, "TypeScript": 18, "Python": 8, "Shell": 2}',
 62000, 9800, 62000, 193.75,
 'essential-js-design-patterns', 28800, 'https://github.com/addyosmani/essential-js-design-patterns',
 'backbone-fundamentals', 4200, 'https://github.com/addyosmani/backbone-fundamentals',
 142, 295, 22, 48, 272, 4000, 'performance-budgets', '2026-06-02 18:00:00'),

-- 8. microsoft
(8,
 'C#', '{"C#": 1420, "TypeScript": 980, "Python": 680, "JavaScript": 580, "C++": 340, "Java": 280, "Go": 220, "Rust": 180}',
 1840000, 498000, 1840000, 378.44,
 'TypeScript', 102000, 'https://github.com/microsoft/TypeScript',
 'vscode', 88000,  'https://github.com/microsoft/vscode',
 2800, 4400, 88, 220, 4642, 2600, 'vscode', '2026-06-02 18:00:00');


-- ============================================================
-- Quick verification queries
-- ============================================================
SELECT '=== profiles ===' AS info;
SELECT id, username, name, followers, public_repos, engagement_score, profile_completeness
FROM profiles
ORDER BY followers DESC;

SELECT '=== repo_insights ===' AS info;
SELECT ri.id, p.username, ri.top_language, ri.total_stars, ri.most_starred_repo
FROM repo_insights ri
JOIN profiles p ON p.id = ri.profile_id
ORDER BY ri.total_stars DESC;

SELECT '=== profile_summary view ===' AS info;
SELECT username, followers, total_stars, top_language, engagement_score
FROM profile_summary
ORDER BY total_stars DESC;
