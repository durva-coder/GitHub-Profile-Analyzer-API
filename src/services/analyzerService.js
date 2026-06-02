'use strict';

/**
 * Analyzes raw GitHub profile + repos data and returns structured insight objects
 * ready to be persisted to the `profiles` and `repo_insights` tables.
 */

/**
 * Compute a 0–100 profile completeness score.
 * Fields checked: name, bio, location, company, blog, email, twitter_username, hireable
 */
function computeProfileCompleteness(user) {
  const fields = ['name', 'bio', 'location', 'company', 'blog', 'email', 'twitter_username'];
  const filled = fields.filter((f) => user[f] && String(user[f]).trim() !== '').length;
  // Each of the 7 fields is worth ~14 points; hireable bool adds ~2
  const score = Math.round((filled / fields.length) * 100);
  return Math.min(score, 100);
}

/**
 * Compute an engagement score: followers per repo, scaled to 2 decimals.
 * Higher = more community interest relative to output.
 */
function computeEngagementScore(followers, publicRepos) {
  if (publicRepos === 0) return 0;
  return parseFloat((followers / publicRepos).toFixed(2));
}

/**
 * Build the profile insight object from a raw GitHub user response.
 * @param {Object} user  — raw GitHub API user object
 * @returns {Object}
 */
function buildProfileInsight(user) {
  return {
    github_id:            user.id,
    username:             user.login,
    name:                 user.name         || null,
    bio:                  user.bio          || null,
    avatar_url:           user.avatar_url   || null,
    location:             user.location     || null,
    company:              user.company      || null,
    blog:                 user.blog         || null,
    email:                user.email        || null,
    twitter_username:     user.twitter_username || null,
    public_repos:         user.public_repos  || 0,
    public_gists:         user.public_gists  || 0,
    followers:            user.followers     || 0,
    following:            user.following     || 0,
    hireable:             user.hireable      ?? null,
    account_type:         user.type          || 'User',
    engagement_score:     computeEngagementScore(user.followers || 0, user.public_repos || 0),
    profile_completeness: computeProfileCompleteness(user),
    created_at_github:    user.created_at ? new Date(user.created_at) : null,
    updated_at_github:    user.updated_at ? new Date(user.updated_at) : null,
  };
}

/**
 * Build the repo insight object from an array of raw GitHub repo objects.
 * @param {Array}  repos     — array of raw GitHub API repo objects
 * @returns {Object}
 */
function buildRepoInsight(repos) {
  if (!repos || repos.length === 0) {
    return {
      top_language:               null,
      languages_used:             {},
      total_stars:                0,
      total_forks:                0,
      total_watchers:             0,
      avg_stars_per_repo:         0,
      most_starred_repo:          null,
      most_starred_repo_stars:    0,
      most_starred_repo_url:      null,
      most_forked_repo:           null,
      most_forked_repo_forks:     0,
      most_forked_repo_url:       null,
      repos_with_topics:          0,
      repos_with_description:     0,
      archived_repos:             0,
      forked_repos:               0,
      original_repos:             0,
      avg_repo_age_days:          0,
      most_recently_updated_repo: null,
    };
  }

  // ── Language distribution ─────────────────────────────────────────────────
  const languageCount = {};
  for (const repo of repos) {
    if (repo.language) {
      languageCount[repo.language] = (languageCount[repo.language] || 0) + 1;
    }
  }

  const topLanguage =
    Object.keys(languageCount).sort((a, b) => languageCount[b] - languageCount[a])[0] || null;

  // ── Star / fork / watcher totals ──────────────────────────────────────────
  const totalStars    = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks    = repos.reduce((sum, r) => sum + (r.forks_count     || 0), 0);
  const totalWatchers = repos.reduce((sum, r) => sum + (r.watchers_count  || 0), 0);
  const avgStars      = parseFloat((totalStars / repos.length).toFixed(2));

  // ── Most starred repo ─────────────────────────────────────────────────────
  const mostStarred = repos.reduce(
    (best, r) => (r.stargazers_count > best.stargazers_count ? r : best),
    repos[0]
  );

  // ── Most forked repo ──────────────────────────────────────────────────────
  const mostForked = repos.reduce(
    (best, r) => (r.forks_count > best.forks_count ? r : best),
    repos[0]
  );

  // ── Most recently updated ─────────────────────────────────────────────────
  const mostRecent = repos.reduce(
    (best, r) => (new Date(r.pushed_at) > new Date(best.pushed_at) ? r : best),
    repos[0]
  );

  // ── Repo categorisation ───────────────────────────────────────────────────
  const reposWithTopics      = repos.filter((r) => r.topics && r.topics.length > 0).length;
  const reposWithDescription = repos.filter((r) => r.description && r.description.trim() !== '').length;
  const archivedRepos        = repos.filter((r) => r.archived).length;
  const forkedRepos          = repos.filter((r) => r.fork).length;
  const originalRepos        = repos.length - forkedRepos;

  // ── Average repo age (days since creation) ────────────────────────────────
  const now = Date.now();
  const totalAgeDays = repos.reduce((sum, r) => {
    const created = new Date(r.created_at).getTime();
    return sum + Math.floor((now - created) / 86400000);
  }, 0);
  const avgRepoAgeDays = Math.round(totalAgeDays / repos.length);

  return {
    top_language:               topLanguage,
    languages_used:             languageCount,
    total_stars:                totalStars,
    total_forks:                totalForks,
    total_watchers:             totalWatchers,
    avg_stars_per_repo:         avgStars,
    most_starred_repo:          mostStarred?.name         || null,
    most_starred_repo_stars:    mostStarred?.stargazers_count || 0,
    most_starred_repo_url:      mostStarred?.html_url     || null,
    most_forked_repo:           mostForked?.name          || null,
    most_forked_repo_forks:     mostForked?.forks_count   || 0,
    most_forked_repo_url:       mostForked?.html_url      || null,
    repos_with_topics:          reposWithTopics,
    repos_with_description:     reposWithDescription,
    archived_repos:             archivedRepos,
    forked_repos:               forkedRepos,
    original_repos:             originalRepos,
    avg_repo_age_days:          avgRepoAgeDays,
    most_recently_updated_repo: mostRecent?.name          || null,
  };
}

module.exports = { buildProfileInsight, buildRepoInsight };
