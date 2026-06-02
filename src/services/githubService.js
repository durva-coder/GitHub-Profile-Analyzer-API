'use strict';

const axios = require('axios');
require('dotenv').config();

const GITHUB_API_BASE = 'https://api.github.com';

// Build headers — token is optional but strongly recommended (60 → 5000 req/hr)
function buildHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

const githubClient = axios.create({
  baseURL: GITHUB_API_BASE,
  timeout: 15000,
  headers: buildHeaders(),
});

/**
 * Fetch a GitHub user's public profile.
 * @param {string} username
 * @returns {Promise<Object>} GitHub user object
 */
async function fetchUserProfile(username) {
  try {
    const { data, headers } = await githubClient.get(`/users/${username}`);
    return {
      data,
      rateLimit: {
        limit:     headers['x-ratelimit-limit'],
        remaining: headers['x-ratelimit-remaining'],
        reset:     headers['x-ratelimit-reset'],
      },
    };
  } catch (err) {
    if (err.response) {
      const status = err.response.status;
      if (status === 404) {
        const e = new Error(`GitHub user '${username}' not found.`);
        e.statusCode = 404;
        throw e;
      }
      if (status === 403 || status === 429) {
        const e = new Error('GitHub API rate limit exceeded. Add a GITHUB_TOKEN to your .env file.');
        e.statusCode = 429;
        throw e;
      }
    }
    throw err;
  }
}

/**
 * Fetch all public repositories for a user (up to 100 via pagination).
 * @param {string} username
 * @returns {Promise<Array>} Array of repo objects
 */
async function fetchUserRepos(username) {
  const repos = [];
  let page = 1;
  const perPage = 100;

  // GitHub caps at 100 per page; loop until no more results
  while (true) {
    const { data } = await githubClient.get(`/users/${username}/repos`, {
      params: {
        type:     'public',
        sort:     'updated',
        per_page: perPage,
        page,
      },
    });

    repos.push(...data);

    // If fewer than perPage returned, we've reached the last page
    if (data.length < perPage) break;
    page++;
  }

  return repos;
}

module.exports = { fetchUserProfile, fetchUserRepos };
