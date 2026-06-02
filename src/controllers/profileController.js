'use strict';

const { pool }              = require('../config/db');
const { fetchUserProfile, fetchUserRepos } = require('../services/githubService');
const { buildProfileInsight, buildRepoInsight } = require('../services/analyzerService');

// ─────────────────────────────────────────────────────────────────────────────
// Helper — standard JSON response wrapper
// ─────────────────────────────────────────────────────────────────────────────
const ok  = (res, data, meta = {}) =>
  res.status(200).json({ success: true,  ...meta, data });

const created = (res, data, meta = {}) =>
  res.status(201).json({ success: true,  ...meta, data });

const fail = (res, statusCode, message) =>
  res.status(statusCode).json({ success: false, error: message });

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/profiles/analyze/:username
// Fetch profile from GitHub, compute insights, upsert into DB
// ─────────────────────────────────────────────────────────────────────────────
async function analyzeProfile(req, res) {
  const { username } = req.params;

  // Basic username sanity check (GitHub allows alphanumerics and hyphens, 1–39 chars)
  if (!/^[a-zA-Z0-9]([a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(username)) {
    return fail(res, 400, 'Invalid GitHub username format.');
  }

  try {
    // 1. Fetch from GitHub
    const { data: user, rateLimit } = await fetchUserProfile(username);
    const repos                      = await fetchUserRepos(username);

    // 2. Compute insights
    const profileData = buildProfileInsight(user);
    const repoData    = buildRepoInsight(repos);

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // 3. Upsert profile (INSERT ... ON DUPLICATE KEY UPDATE)
      const profileUpsertSql = `
        INSERT INTO profiles
          (github_id, username, name, bio, avatar_url, location, company, blog,
           email, twitter_username, public_repos, public_gists, followers,
           following, hireable, account_type, engagement_score,
           profile_completeness, created_at_github, updated_at_github, analyzed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
          name                 = VALUES(name),
          bio                  = VALUES(bio),
          avatar_url           = VALUES(avatar_url),
          location             = VALUES(location),
          company              = VALUES(company),
          blog                 = VALUES(blog),
          email                = VALUES(email),
          twitter_username     = VALUES(twitter_username),
          public_repos         = VALUES(public_repos),
          public_gists         = VALUES(public_gists),
          followers            = VALUES(followers),
          following            = VALUES(following),
          hireable             = VALUES(hireable),
          account_type         = VALUES(account_type),
          engagement_score     = VALUES(engagement_score),
          profile_completeness = VALUES(profile_completeness),
          updated_at_github    = VALUES(updated_at_github),
          analyzed_at          = NOW()
      `;

      const profileValues = [
        profileData.github_id,
        profileData.username,
        profileData.name,
        profileData.bio,
        profileData.avatar_url,
        profileData.location,
        profileData.company,
        profileData.blog,
        profileData.email,
        profileData.twitter_username,
        profileData.public_repos,
        profileData.public_gists,
        profileData.followers,
        profileData.following,
        profileData.hireable,
        profileData.account_type,
        profileData.engagement_score,
        profileData.profile_completeness,
        profileData.created_at_github,
        profileData.updated_at_github,
      ];

      const [profileResult] = await conn.execute(profileUpsertSql, profileValues);

      // Resolve the profile's DB id (INSERT gives insertId; UPDATE requires SELECT)
      let profileId = profileResult.insertId;
      if (!profileId) {
        const [[row]] = await conn.execute(
          'SELECT id FROM profiles WHERE username = ?',
          [profileData.username]
        );
        profileId = row.id;
      }

      // 4. Upsert repo_insights
      const repoUpsertSql = `
        INSERT INTO repo_insights
          (profile_id, top_language, languages_used, total_stars, total_forks,
           total_watchers, avg_stars_per_repo, most_starred_repo,
           most_starred_repo_stars, most_starred_repo_url,
           most_forked_repo, most_forked_repo_forks, most_forked_repo_url,
           repos_with_topics, repos_with_description, archived_repos,
           forked_repos, original_repos, avg_repo_age_days,
           most_recently_updated_repo, analyzed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        ON DUPLICATE KEY UPDATE
          top_language               = VALUES(top_language),
          languages_used             = VALUES(languages_used),
          total_stars                = VALUES(total_stars),
          total_forks                = VALUES(total_forks),
          total_watchers             = VALUES(total_watchers),
          avg_stars_per_repo         = VALUES(avg_stars_per_repo),
          most_starred_repo          = VALUES(most_starred_repo),
          most_starred_repo_stars    = VALUES(most_starred_repo_stars),
          most_starred_repo_url      = VALUES(most_starred_repo_url),
          most_forked_repo           = VALUES(most_forked_repo),
          most_forked_repo_forks     = VALUES(most_forked_repo_forks),
          most_forked_repo_url       = VALUES(most_forked_repo_url),
          repos_with_topics          = VALUES(repos_with_topics),
          repos_with_description     = VALUES(repos_with_description),
          archived_repos             = VALUES(archived_repos),
          forked_repos               = VALUES(forked_repos),
          original_repos             = VALUES(original_repos),
          avg_repo_age_days          = VALUES(avg_repo_age_days),
          most_recently_updated_repo = VALUES(most_recently_updated_repo),
          analyzed_at                = NOW()
      `;

      const repoValues = [
        profileId,
        repoData.top_language,
        JSON.stringify(repoData.languages_used),
        repoData.total_stars,
        repoData.total_forks,
        repoData.total_watchers,
        repoData.avg_stars_per_repo,
        repoData.most_starred_repo,
        repoData.most_starred_repo_stars,
        repoData.most_starred_repo_url,
        repoData.most_forked_repo,
        repoData.most_forked_repo_forks,
        repoData.most_forked_repo_url,
        repoData.repos_with_topics,
        repoData.repos_with_description,
        repoData.archived_repos,
        repoData.forked_repos,
        repoData.original_repos,
        repoData.avg_repo_age_days,
        repoData.most_recently_updated_repo,
      ];

      await conn.execute(repoUpsertSql, repoValues);
      await conn.commit();

      // 5. Return the full stored record
      const [[stored]] = await conn.execute(
        `SELECT p.*, r.top_language, r.languages_used, r.total_stars, r.total_forks,
                r.total_watchers, r.avg_stars_per_repo,
                r.most_starred_repo, r.most_starred_repo_stars, r.most_starred_repo_url,
                r.most_forked_repo, r.most_forked_repo_forks, r.most_forked_repo_url,
                r.repos_with_topics, r.repos_with_description, r.archived_repos,
                r.forked_repos, r.original_repos, r.avg_repo_age_days,
                r.most_recently_updated_repo
         FROM profiles p
         LEFT JOIN repo_insights r ON r.profile_id = p.id
         WHERE p.id = ?`,
        [profileId]
      );

      // Expose remaining GitHub API quota in response headers
      res.set('X-RateLimit-Limit',     rateLimit.limit);
      res.set('X-RateLimit-Remaining', rateLimit.remaining);
      res.set('X-RateLimit-Reset',     rateLimit.reset);

      const isNew = profileResult.insertId > 0;
      const respond = isNew ? created : ok;
      return respond(res, stored, {
        message: isNew
          ? `Profile '${username}' analyzed and stored.`
          : `Profile '${username}' re-analyzed and updated.`,
      });

    } catch (dbErr) {
      await conn.rollback();
      throw dbErr;
    } finally {
      conn.release();
    }

  } catch (err) {
    if (err.statusCode) {
      return fail(res, err.statusCode, err.message);
    }
    console.error('[analyzeProfile] Unexpected error:', err);
    return fail(res, 500, 'Internal server error. Please try again later.');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profiles
// List all stored profiles with pagination
// ─────────────────────────────────────────────────────────────────────────────
async function getAllProfiles(req, res) {
  try {
    const page  = Math.max(1, parseInt(req.query.page  || '1',  10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const offset = (page - 1) * limit;

    const sortBy    = ['followers', 'public_repos', 'total_stars', 'analyzed_at', 'engagement_score']
      .includes(req.query.sort) ? req.query.sort : 'analyzed_at';
    const sortOrder = req.query.order === 'asc' ? 'ASC' : 'DESC';

    const [[{ total }]] = await pool.execute('SELECT COUNT(*) AS total FROM profiles');

    const [rows] = await pool.execute(
      `SELECT p.id, p.username, p.name, p.avatar_url, p.location, p.account_type,
              p.public_repos, p.followers, p.following, p.engagement_score,
              p.profile_completeness, p.analyzed_at,
              r.top_language, r.total_stars, r.total_forks, r.original_repos
       FROM profiles p
       LEFT JOIN repo_insights r ON r.profile_id = p.id
       ORDER BY p.${sortBy} ${sortOrder}
       LIMIT ${limit} OFFSET ${offset}`
    );

    return ok(res, rows, {
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error('[getAllProfiles] Error:', err);
    return fail(res, 500, 'Failed to retrieve profiles.');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/profiles/:username
// Fetch a single stored profile with full insights
// ─────────────────────────────────────────────────────────────────────────────
async function getProfile(req, res) {
  try {
    const { username } = req.params;

    const [rows] = await pool.execute(
      `SELECT p.*, r.top_language, r.languages_used, r.total_stars, r.total_forks,
              r.total_watchers, r.avg_stars_per_repo,
              r.most_starred_repo, r.most_starred_repo_stars, r.most_starred_repo_url,
              r.most_forked_repo, r.most_forked_repo_forks, r.most_forked_repo_url,
              r.repos_with_topics, r.repos_with_description, r.archived_repos,
              r.forked_repos, r.original_repos, r.avg_repo_age_days,
              r.most_recently_updated_repo, r.analyzed_at AS repo_analyzed_at
       FROM profiles p
       LEFT JOIN repo_insights r ON r.profile_id = p.id
       WHERE p.username = ?`,
      [username]
    );

    if (rows.length === 0) {
      return fail(res, 404, `Profile '${username}' not found in the database. Analyze it first via POST /api/profiles/analyze/${username}`);
    }

    return ok(res, rows[0]);
  } catch (err) {
    console.error('[getProfile] Error:', err);
    return fail(res, 500, 'Failed to retrieve profile.');
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// DELETE /api/profiles/:username
// Remove a profile and its related repo_insights (cascade)
// ─────────────────────────────────────────────────────────────────────────────
async function deleteProfile(req, res) {
  try {
    const { username } = req.params;
    const [result] = await pool.execute(
      'DELETE FROM profiles WHERE username = ?',
      [username]
    );

    if (result.affectedRows === 0) {
      return fail(res, 404, `Profile '${username}' not found.`);
    }

    return ok(res, null, { message: `Profile '${username}' deleted successfully.` });
  } catch (err) {
    console.error('[deleteProfile] Error:', err);
    return fail(res, 500, 'Failed to delete profile.');
  }
}

module.exports = { analyzeProfile, getAllProfiles, getProfile, deleteProfile };
