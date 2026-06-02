# GitHub Profile Analyzer API

A RESTful backend service built with **Node.js**, **Express.js**, and **MySQL** that fetches public GitHub user data via the GitHub API, computes rich insights, and persists them to a database.

---

## Features

- 🔍 **Deep Profile Analysis** — fetches core user data: bio, followers, repos, gists, location, company, etc.
- 📊 **Repository Analytics** — scans up to 100 public repos and computes:
  - Language distribution & top language
  - Total / average stars, forks, watchers
  - Most starred & most forked repositories
  - Repo age, topic usage, description coverage
  - Original vs forked repo split
- ♻️ **Re-analysis / Upsert** — re-calling analyze updates existing records instead of duplicating
- 📄 **Paginated List** — sortable by followers, stars, repos, engagement score, or analysis date
- 🔐 **GitHub Token Support** — raises rate limit from 60 → 5,000 requests/hr
- 💥 **Graceful Error Handling** — clear messages for 404 users, rate limits, invalid usernames

---

## Tech Stack

| Layer       | Technology          |
|-------------|---------------------|
| Runtime     | Node.js             |
| Framework   | Express.js          |
| Database    | MySQL 8.x           |
| GitHub Data | GitHub REST API v3  |
| HTTP Client | Axios               |

---

## Project Structure

```
github-profile-analyzer/
├── src/
│   ├── config/
│   │   └── db.js                   # MySQL connection pool
│   ├── controllers/
│   │   └── profileController.js    # Route handler logic
│   ├── routes/
│   │   └── profileRoutes.js        # Express router
│   ├── services/
│   │   ├── githubService.js        # GitHub API calls
│   │   └── analyzerService.js      # Insight computation
│   └── app.js                      # Express entry point
├── database/
│   └── schema.sql                  # DB schema (run this first)
├── postman/
│   └── GitHub_Profile_Analyzer.postman_collection.json
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Setup Instructions

### Prerequisites

- Node.js >= 18
- MySQL 8.x running locally (or remote)
- A GitHub account (optional, but recommended for a personal access token)

---

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/github-profile-analyzer-api.git
cd github-profile-analyzer-api
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=github_analyzer

# Optional but strongly recommended (raises rate limit 60 → 5000 req/hr)
# Generate at: https://github.com/settings/tokens (no scopes needed)
GITHUB_TOKEN=ghp_your_token_here
```

### 4. Set Up the Database

Connect to MySQL and run the schema:

```bash
mysql -u root -p < database/schema.sql
```

Or paste `database/schema.sql` contents into MySQL Workbench / DBeaver.

This creates:
- `github_analyzer` database
- `profiles` table
- `repo_insights` table
- `profile_summary` view

### 5. Start the Server

```bash
# Development (auto-restart on file changes)
npm run dev

# Production
npm start
```

You should see:

```
✅  MySQL connected — host: localhost, db: github_analyzer
🚀  Server running at http://localhost:3000
```

---

## API Reference

### Base URL

```
http://localhost:3000/api
```

---

### `GET /health`

Health check — confirms the server is running.

**Response:**
```json
{
  "success": true,
  "message": "GitHub Profile Analyzer API is running.",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "version": "1.0.0"
}
```

---

### `POST /profiles/analyze/:username`

Fetches a GitHub user's profile and repositories, computes insights, and stores them in MySQL.

- First call → `201 Created`
- Subsequent calls → `200 OK` (data refreshed)

**Example:**
```bash
curl -X POST http://localhost:3000/api/profiles/analyze/torvalds
```

**Response** *(abbreviated)*:
```json
{
  "success": true,
  "message": "Profile 'torvalds' analyzed and stored.",
  "data": {
    "username": "torvalds",
    "name": "Linus Torvalds",
    "public_repos": 8,
    "followers": 230000,
    "engagement_score": 28750.00,
    "profile_completeness": 71,
    "top_language": "C",
    "total_stars": 210000,
    "most_starred_repo": "linux",
    ...
  }
}
```

**Response Headers:**
```
X-RateLimit-Limit: 5000
X-RateLimit-Remaining: 4998
X-RateLimit-Reset: 1700000000
```

---

### `GET /profiles`

Returns a paginated list of all analyzed profiles.

**Query Parameters:**

| Param   | Default       | Options |
|---------|---------------|---------|
| `page`  | `1`           | any integer |
| `limit` | `20`          | 1–100 |
| `sort`  | `analyzed_at` | `followers`, `public_repos`, `total_stars`, `analyzed_at`, `engagement_score` |
| `order` | `desc`        | `asc`, `desc` |

**Example:**
```bash
curl "http://localhost:3000/api/profiles?sort=total_stars&order=desc&limit=10"
```

**Response:**
```json
{
  "success": true,
  "pagination": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  },
  "data": [ ... ]
}
```

---

### `GET /profiles/:username`

Returns the full stored profile + all repo insights for a single user.

**Example:**
```bash
curl http://localhost:3000/api/profiles/torvalds
```

---

### `DELETE /profiles/:username`

Removes a profile and all associated repo insights from the database.

**Example:**
```bash
curl -X DELETE http://localhost:3000/api/profiles/torvalds
```

**Response:**
```json
{
  "success": true,
  "message": "Profile 'torvalds' deleted successfully.",
  "data": null
}
```

---

## Database Schema

### `profiles`

| Column                | Type           | Description |
|-----------------------|----------------|-------------|
| `id`                  | INT PK         | Auto-increment |
| `github_id`           | BIGINT UNIQUE  | GitHub's internal user ID |
| `username`            | VARCHAR(100)   | GitHub login |
| `name`                | VARCHAR(200)   | Display name |
| `bio`                 | TEXT           | Profile bio |
| `avatar_url`          | VARCHAR(500)   | Profile picture URL |
| `location`            | VARCHAR(200)   | Self-reported location |
| `company`             | VARCHAR(200)   | Company affiliation |
| `blog`                | VARCHAR(500)   | Website/blog URL |
| `email`               | VARCHAR(200)   | Public email |
| `twitter_username`    | VARCHAR(100)   | Twitter handle |
| `public_repos`        | INT            | Number of public repos |
| `public_gists`        | INT            | Number of public gists |
| `followers`           | INT            | Follower count |
| `following`           | INT            | Following count |
| `hireable`            | BOOLEAN        | Open to hire flag |
| `account_type`        | VARCHAR(20)    | `User` or `Organization` |
| `engagement_score`    | DECIMAL(10,2)  | followers ÷ public_repos |
| `profile_completeness`| INT            | 0–100 completeness score |
| `created_at_github`   | DATETIME       | GitHub account creation date |
| `analyzed_at`         | DATETIME       | When last analyzed |

### `repo_insights`

| Column                      | Type           | Description |
|-----------------------------|----------------|-------------|
| `profile_id`                | INT FK         | References `profiles.id` |
| `top_language`              | VARCHAR(100)   | Most used language |
| `languages_used`            | JSON           | `{"JS": 10, "Python": 3}` |
| `total_stars`               | INT            | Sum of all stargazers |
| `total_forks`               | INT            | Sum of all forks |
| `avg_stars_per_repo`        | DECIMAL(10,2)  | |
| `most_starred_repo`         | VARCHAR(200)   | Repo name |
| `most_starred_repo_stars`   | INT            | |
| `most_forked_repo`          | VARCHAR(200)   | |
| `repos_with_topics`         | INT            | Repos using GitHub topics |
| `original_repos`            | INT            | Non-forked repos |
| `forked_repos`              | INT            | Forked repos |
| `avg_repo_age_days`         | INT            | Average age in days |
| `most_recently_updated_repo`| VARCHAR(200)   | Most recently pushed repo |

---

## Postman Collection

Import `postman/GitHub_Profile_Analyzer.postman_collection.json` into Postman.

Set the `baseUrl` collection variable to your server URL (default: `http://localhost:3000`).

---

## Error Responses

All errors follow the same shape:

```json
{
  "success": false,
  "error": "Human-readable error message"
}
```

| Status | Scenario |
|--------|----------|
| `400`  | Invalid GitHub username format |
| `404`  | User not found on GitHub / not yet analyzed |
| `429`  | GitHub API rate limit exceeded |
| `500`  | Internal server error |

---

## Deployment

### Railway / Render / Fly.io

1. Set all environment variables from `.env.example` in the dashboard
2. Use a managed MySQL add-on (PlanetScale, Railway MySQL, etc.)
3. Run `schema.sql` against the hosted database
4. Deploy — `npm start` is the start command

---

## License

MIT
