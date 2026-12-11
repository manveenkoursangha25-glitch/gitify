
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import pool from '@/lib/db';

const GITHUB_API = 'https://api.github.com';
const MAX_REPO_PAGES = 10;
const MAX_COMMIT_PAGES = 10;
const PER_PAGE = 100;

// --------------------------------------------------
// 1. USER LEVEL
// --------------------------------------------------

function getUserLevel(totalCommits, totalRepos) {
  if (totalCommits > 500 || totalRepos > 15) {
    return {
      level: 'Pro',
      icon: '🚀',
      color: 'from-yellow-600/30 to-orange-600/30',
      badge: '🏆 Professional Developer',
    };
  }

  if (totalCommits >= 100 || totalRepos >= 5) {
    return {
      level: 'Learner',
      icon: '📚',
      color: 'from-blue-600/30 to-cyan-600/30',
      badge: '🌟 Active Learner',
    };
  }

  return {
    level: 'Beginner',
    icon: '🌱',
    color: 'from-green-600/30 to-emerald-600/30',
    badge: '💪 Starting Strong',
  };
}

// --------------------------------------------------
// 2. ACTUAL GITHUB ACCOUNT AGE
// --------------------------------------------------

function calculateGitHubAge(createdAt) {
  const created = new Date(createdAt);
  const now = new Date();

  let years = now.getUTCFullYear() - created.getUTCFullYear();
  let months = now.getUTCMonth() - created.getUTCMonth();

  if (now.getUTCDate() < created.getUTCDate()) {
    months--;
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  years = Math.max(0, years);
  months = Math.max(0, months);

  const totalMonths = years * 12 + months;

  let level;
  let icon;
  let description;

  if (years >= 8) {
    level = 'Veteran';
    icon = '👑';
    description = 'An experienced member of the GitHub community.';
  } else if (years >= 5) {
    level = 'Established';
    icon = '🏆';
    description = 'You have built a long-standing GitHub presence.';
  } else if (years >= 2) {
    level = 'Growing';
    icon = '🚀';
    description = 'Your developer journey is progressing.';
  } else {
    level = 'Newcomer';
    icon = '🌱';
    description = 'Your GitHub journey is just getting started.';
  }

  const estimatedYears =
    `${years} years, ${months} months`;

  return {
    level,
    icon,
    estimatedYears,
    description,
    score: Math.min(100, Math.round((totalMonths / 120) * 100)),
  };
}

// --------------------------------------------------
// 3. CALCULATE REAL CODING STREAK
// --------------------------------------------------

function calculateLongestStreak(commitDates) {
  const uniqueDays = [
    ...new Set(
      commitDates.map(date =>
        new Date(date).toISOString().slice(0, 10)
      )
    ),
  ].sort();

  let longestStreak = 0;
  let currentStreak = 0;
  let previousDate = null;

  for (const day of uniqueDays) {
    const currentDate = new Date(`${day}T00:00:00Z`);

    if (
      previousDate &&
      currentDate.getTime() - previousDate.getTime() ===
        86400000
    ) {
      currentStreak++;
    } else {
      currentStreak = 1;
    }

    longestStreak = Math.max(
      longestStreak,
      currentStreak
    );

    previousDate = currentDate;
  }

  return longestStreak;
}

// --------------------------------------------------
// 4. GITHUB API HELPER
// --------------------------------------------------

async function githubFetch(url, headers) {
  const response = await fetch(url, {
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    let message = `GitHub API error: ${response.status}`;

    try {
      const data = await response.json();
      message = data.message || message;
    } catch {
      // Keep default error message.
    }

    const error = new Error(message);
    error.status = response.status;

    if (response.status === 403 || response.status === 429) {
      error.rateLimited =
        response.headers.get('x-ratelimit-remaining') === '0' ||
        response.status === 429;
    }

    throw error;
  }

  return response.json();
}

// --------------------------------------------------
// 5. FETCH ALL AVAILABLE PUBLIC REPOSITORIES
// --------------------------------------------------

async function fetchAllRepositories(username, headers) {
  const repositories = [];

  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const url =
      `${GITHUB_API}/users/${encodeURIComponent(username)}/repos` +
      `?type=owner&per_page=${PER_PAGE}&page=${page}`;

    const data = await githubFetch(url, headers);

    if (!Array.isArray(data)) {
      throw new Error('Invalid repository response from GitHub');
    }

    repositories.push(...data);

    if (data.length < PER_PAGE) {
      break;
    }
  }

  return repositories;
}

// --------------------------------------------------
// 6. FETCH YEARLY COMMITS USING GITHUB SEARCH
// --------------------------------------------------

async function fetchYearlyCommits(
  username,
  year,
  headers
) {
  const startDate = `${year}-01-01`;
  const endDate = `${year}-12-31`;

  const query =
    `author:${username} author-date:${startDate}..${endDate}`;

  const commits = [];
  let totalCount = 0;

  for (let page = 1; page <= MAX_COMMIT_PAGES; page++) {
    const params = new URLSearchParams({
      q: query,
      per_page: String(PER_PAGE),
      page: String(page),
      sort: 'author-date',
      order: 'asc',
    });

    const data = await githubFetch(
      `${GITHUB_API}/search/commits?${params}`,
      headers
    );

    totalCount = data.total_count || 0;

    const items = data.items || [];
    commits.push(...items);

    if (
      items.length < PER_PAGE ||
      commits.length >= totalCount ||
      commits.length >= 1000
    ) {
      break;
    }
  }

  return {
    commits,
    totalCount,
    complete: commits.length >= totalCount,
  };
}

// --------------------------------------------------
// 7. FETCH YEARLY PULL REQUESTS AND ISSUES
// --------------------------------------------------

async function fetchSearchCount(
  username,
  type,
  year,
  headers
) {
  const query =
    `author:${username} type:${type} created:${year}-01-01..${year}-12-31`;

  const params = new URLSearchParams({ q: query });

  const data = await githubFetch(
    `${GITHUB_API}/search/issues?${params}`,
    headers
  );

  return data.total_count || 0;
}

async function saveGitifyData({
  userData,
  repos,
  commits,
  year,
  totalCommits,
  totalPRs,
  totalIssues,
  totalStars,
  longestStreak,
  mostActiveHour,
  monthlyCommits,
  commitsByHour,
}) {
  const client = await pool.connect();
  let runId;

  try {
    await client.query('BEGIN');

    // 1. Save GitHub user
    await client.query(
      `INSERT INTO github_users (
        github_user_id, username, display_name, avatar_url,
        profile_location, github_joined_at,
        followers, following, public_repos, updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW())
      ON CONFLICT (github_user_id) DO UPDATE SET
        username = EXCLUDED.username,
        display_name = EXCLUDED.display_name,
        avatar_url = EXCLUDED.avatar_url,
        profile_location = EXCLUDED.profile_location,
        github_joined_at = EXCLUDED.github_joined_at,
        followers = EXCLUDED.followers,
        following = EXCLUDED.following,
        public_repos = EXCLUDED.public_repos,
        updated_at = NOW()`,
      [
        userData.id,
        userData.login,
        userData.name,
        userData.avatar_url,
        userData.location,
        userData.created_at,
        userData.followers,
        userData.following,
        userData.public_repos,
      ]
    );

    // 2. Save repositories and their primary languages
    for (const repo of repos) {
      let languageId = null;

      if (repo.language) {
        const languageResult = await client.query(
          `INSERT INTO languages (language_name)
           VALUES ($1)
           ON CONFLICT (language_name)
           DO UPDATE SET language_name = EXCLUDED.language_name
           RETURNING language_id`,
          [repo.language]
        );

        languageId = languageResult.rows[0].language_id;
      }

      await client.query(
        `INSERT INTO repositories (
          github_repo_id, github_user_id, repository_name,
          full_name, description, html_url, is_private,
          stars_count, forks_count, primary_language_id,
          github_created_at, github_updated_at
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
        ON CONFLICT (github_repo_id) DO UPDATE SET
          repository_name = EXCLUDED.repository_name,
          full_name = EXCLUDED.full_name,
          description = EXCLUDED.description,
          html_url = EXCLUDED.html_url,
          is_private = EXCLUDED.is_private,
          stars_count = EXCLUDED.stars_count,
          forks_count = EXCLUDED.forks_count,
          primary_language_id = EXCLUDED.primary_language_id,
          github_updated_at = EXCLUDED.github_updated_at`,
        [
          repo.id,
          userData.id,
          repo.name,
          repo.full_name,
          repo.description,
          repo.html_url,
          repo.private,
          repo.stargazers_count || 0,
          repo.forks_count || 0,
          languageId,
          repo.created_at,
          repo.updated_at,
        ]
      );
    }

    // 3. Create a collection run
    const runResult = await client.query(
      `INSERT INTO collection_runs (
        github_user_id, collection_year, collection_status
      )
      VALUES ($1,$2,'running')
      RETURNING run_id`,
      [userData.id, year]
    );

    runId = runResult.rows[0].run_id;

    // 4. Record repositories included in this run
    for (const repo of repos) {
      await client.query(
        `INSERT INTO collection_run_repositories (
          run_id, github_repo_id, commits_fetched
        )
        VALUES ($1,$2,0)
        ON CONFLICT (run_id, github_repo_id) DO NOTHING`,
        [runId, repo.id]
      );
    }

    // 5. Save individual commits
    const savedCommitKeys = new Set();

    for (const item of commits) {
      const repo = item.repository;
      const sha = item.sha;

      if (!repo?.id || !sha) continue;

      const date =
        item.commit?.author?.date ||
        item.commit?.committer?.date;

      if (!date) continue;

      // Search results can include repositories outside
      // the user's owned-repository list.
      await client.query(
        `INSERT INTO repositories (
          github_repo_id, github_user_id, repository_name,
          full_name, html_url, is_private
        )
        VALUES ($1,$2,$3,$4,$5,FALSE)
        ON CONFLICT (github_repo_id) DO NOTHING`,
        [
          repo.id,
          userData.id,
          repo.name,
          repo.full_name,
          repo.html_url,
        ]
      );

      await client.query(
        `INSERT INTO collection_run_repositories (
          run_id, github_repo_id, commits_fetched
        )
        VALUES ($1,$2,0)
        ON CONFLICT (run_id, github_repo_id) DO NOTHING`,
        [runId, repo.id]
      );

      await client.query(
        `INSERT INTO commits (
          github_repo_id, commit_sha, author_login,
          author_date, commit_message, commit_url
        )
        VALUES ($1,$2,$3,$4,$5,$6)
        ON CONFLICT (github_repo_id, commit_sha) DO UPDATE SET
          author_login = EXCLUDED.author_login,
          author_date = EXCLUDED.author_date,
          commit_message = EXCLUDED.commit_message,
          commit_url = EXCLUDED.commit_url`,
        [
          repo.id,
          sha,
          item.author?.login || item.commit?.author?.name || null,
          date,
          item.commit?.message || null,
          item.html_url || null,
        ]
      );

      const key = `${repo.id}:${sha}`;

      if (!savedCommitKeys.has(key)) {
        await client.query(
          `INSERT INTO collection_run_commits (
            run_id, github_repo_id, commit_sha
          )
          VALUES ($1,$2,$3)
          ON CONFLICT DO NOTHING`,
          [runId, repo.id, sha]
        );

        savedCommitKeys.add(key);
      }
    }

    // 6. Update per-repository commit counts
    for (const repo of repos) {
      const result = await client.query(
        `SELECT COUNT(*)::INTEGER AS count
         FROM collection_run_commits
         WHERE run_id = $1 AND github_repo_id = $2`,
        [runId, repo.id]
      );

      await client.query(
        `UPDATE collection_run_repositories
         SET commits_fetched = $1
         WHERE run_id = $2 AND github_repo_id = $3`,
        [result.rows[0].count, runId, repo.id]
      );
    }

    // 7. Save summary metrics
    await client.query(
      `INSERT INTO collection_run_metrics (
        run_id, total_commits, total_repositories,
        total_pull_requests, total_issues, total_stars,
        estimated_longest_streak, most_active_hour
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        runId,
        totalCommits,
        repos.length,
        totalPRs,
        totalIssues,
        totalStars,
        longestStreak,
        mostActiveHour,
      ]
    );

    // 8. Save monthly activity
    for (let i = 0; i < 12; i++) {
      await client.query(
        `INSERT INTO monthly_commit_activity (
          run_id, month_number, commit_count
        )
        VALUES ($1,$2,$3)`,
        [runId, i + 1, monthlyCommits[i]]
      );
    }

    // 9. Save hourly activity
    for (let i = 0; i < 24; i++) {
      await client.query(
        `INSERT INTO hourly_commit_activity (
          run_id, hour_number, commit_count
        )
        VALUES ($1,$2,$3)`,
        [runId, i, commitsByHour[i]]
      );
    }

    // 10. Mark collection as completed
    await client.query(
      `UPDATE collection_runs
       SET collection_status = 'completed',
           completed_at = NOW()
       WHERE run_id = $1`,
      [runId]
    );

    await client.query('COMMIT');

    return runId;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

// --------------------------------------------------
// 8. MAIN GET API
// --------------------------------------------------

export async function GET(request, { params }) {
  try {
    const { username } = await params;

    if (
      !username ||
      !/^[a-zA-Z0-9-]{1,39}$/.test(username) ||
      username.startsWith('-') ||
      username.endsWith('-') ||
      username.includes('--')
    ) {
      return NextResponse.json(
        { error: 'Please provide a valid GitHub username.' },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);

    const currentYear = new Date().getFullYear();

    const year = Number(
      searchParams.get('year') || currentYear
    );

    if (
      !Number.isInteger(year) ||
      year < 2008 ||
      year > currentYear
    ) {
      return NextResponse.json(
        { error: 'Invalid year selected.' },
        { status: 400 }
      );
    }

    console.log(
      `Fetching GitHub Wrapped for ${username}, ${year}`
    );

    // Authentication

    const cookieStore = await cookies();
    const token = cookieStore.get('github_token')?.value;

    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'GitHub-Wrapped-App',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    // --------------------------------------------------
    // USER PROFILE
    // --------------------------------------------------

    const userData = await githubFetch(
      `${GITHUB_API}/users/${encodeURIComponent(username)}`,
      headers
    );

    // --------------------------------------------------
    // REPOSITORIES
    // --------------------------------------------------

    const repos = await fetchAllRepositories(
      username,
      headers
    );

    const totalRepos = userData.public_repos || 0;

    let totalStars = 0;
    const languageCount = {};

    repos.forEach(repo => {
      totalStars += repo.stargazers_count || 0;

      if (repo.language) {
        languageCount[repo.language] =
          (languageCount[repo.language] || 0) + 1;
      }
    });

    // --------------------------------------------------
    // YEARLY COMMITS
    // --------------------------------------------------

    const commitResult = await fetchYearlyCommits(
      username,
      year,
      headers
    );

    const commits = commitResult.commits;
    const totalCommits = commitResult.totalCount;

    const commitsByHour = Array(24).fill(0);
    const monthlyCommits = Array(12).fill(0);
    const commitDates = [];

    commits.forEach(item => {
      const dateString =
        item.commit?.author?.date ||
        item.commit?.committer?.date;

      if (!dateString) return;

      const date = new Date(dateString);

      if (Number.isNaN(date.getTime())) return;

      if (date.getUTCFullYear() !== year) return;

      commitDates.push(dateString);

      commitsByHour[date.getUTCHours()]++;
      monthlyCommits[date.getUTCMonth()]++;
    });

    // --------------------------------------------------
    // CODING STREAK
    // --------------------------------------------------

    const longestStreak =
      calculateLongestStreak(commitDates);

    // --------------------------------------------------
    // MOST ACTIVE HOUR
    // --------------------------------------------------

    let mostActiveHour = 12;
    let maxCommits = 0;

    for (let i = 0; i < 24; i++) {
      if (commitsByHour[i] > maxCommits) {
        maxCommits = commitsByHour[i];
        mostActiveHour = i;
      }
    }

    let vibe = 'No activity recorded';

    if (maxCommits > 0) {
      if (mostActiveHour >= 5 && mostActiveHour < 12) {
        vibe = '🌅 Early Bird';
      } else if (
        mostActiveHour >= 12 &&
        mostActiveHour < 17
      ) {
        vibe = '☀️ Day Coder';
      } else if (
        mostActiveHour >= 17 &&
        mostActiveHour < 22
      ) {
        vibe = '🌆 Evening Coder';
      } else {
        vibe = '🦉 Night Owl';
      }
    }

    // --------------------------------------------------
    // PULL REQUESTS AND ISSUES
    // --------------------------------------------------

    const [totalPRs, totalIssues] = await Promise.all([
      fetchSearchCount(username, 'pr', year, headers),
      fetchSearchCount(username, 'issue', year, headers),
    ]);

    // --------------------------------------------------
    // LANGUAGE LOGOS
    // --------------------------------------------------

    const languageLogos = {
      JavaScript:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg',

      TypeScript:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg',

      Python:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg',

      Java:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/java/java-original.svg',

      'C++':
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/cplusplus/cplusplus-original.svg',

      C:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/c/c-original.svg',

      'C#':
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/csharp/csharp-original.svg',

      Go:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/go/go-original.svg',

      Rust:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/rust/rust-plain.svg',

      Ruby:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/ruby/ruby-original.svg',

      PHP:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/php/php-original.svg',

      Swift:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/swift/swift-original.svg',

      Kotlin:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/kotlin/kotlin-original.svg',

      HTML:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg',

      CSS:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg',

      React:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg',

      Node:
        'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/nodejs/nodejs-original.svg',
    };

    // --------------------------------------------------
    // TOP LANGUAGES
    // --------------------------------------------------

    const topLanguages = Object.entries(languageCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        logo:
          languageLogos[name] ||
          'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg',
      }));

    const top3Languages = topLanguages.slice(0, 3);

    // --------------------------------------------------
    // USER CLASSIFICATION
    // --------------------------------------------------

    const userLevel = getUserLevel(
      totalCommits,
      totalRepos
    );

    const gitHubAge = calculateGitHubAge(
      userData.created_at
    );

    // --------------------------------------------------
    // MONTHLY STATISTICS
    // --------------------------------------------------

    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr',
      'May', 'Jun', 'Jul', 'Aug',
      'Sep', 'Oct', 'Nov', 'Dec',
    ];

    const sampledYearlyCommits =
      monthlyCommits.reduce((a, b) => a + b, 0);

    const monthlyPercentages = monthlyCommits.map(
      count =>
        sampledYearlyCommits > 0
          ? Math.round(
              (count / sampledYearlyCommits) * 100
            )
          : 0
    );

    // --------------------------------------------------
    // DATA COVERAGE
    // --------------------------------------------------

    const repositoryDataComplete =
      repos.length >= totalRepos;

    const commitDataComplete =
      commitResult.complete;
// --------------------------------------------------
// SAVE GITHUB DATA TO POSTGRESQL
// --------------------------------------------------

const collectionRunId = await saveGitifyData({
  userData,
  repos,
  commits,
  year,
  totalCommits,
  totalPRs,
  totalIssues,
  totalStars,
  longestStreak,
  mostActiveHour,
  monthlyCommits,
  commitsByHour,
});

console.log(
  `Gitify data saved successfully. Collection run: ${collectionRunId}`
);
    // --------------------------------------------------
    // FINAL RESPONSE
    // Keep existing frontend response fields.
    // --------------------------------------------------

    return NextResponse.json(
      {
        user: {
          name: userData.name || userData.login,
          username: userData.login,
          avatar: userData.avatar_url,
          joinedDate: userData.created_at?.split('T')[0],
          location: userData.location || 'Not specified',
          followers: userData.followers,
          following: userData.following,
        },

        stats: {
          year,

          totalCommits,
          totalRepos,
          longestStreak,
          mostActiveHour,
          vibe,

          totalPRs,
          totalIssues,
          totalStars,

          userLevel,
          gitHubAge,

          sampledCommits: commits.length,
          analyticsSampled: !commitDataComplete,
        },

        languages: topLanguages,
        top3Languages,

        monthlyCommits,
        monthlyPercentages,
        monthNames,
        commitsByHour,

        dataCoverage: {
          commitDataComplete,
          repositoryDataComplete,
          sampledCommits: commits.length,
          availablePublicRepositories: totalRepos,
          analysedRepositories: repos.length,
          timezone: 'UTC',
        },
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
        },
      }
    );

  } catch (error) {
    console.error('GitHub Wrapped API Error:', error);

    if (error.status === 404) {
      return NextResponse.json(
        {
          error: 'GitHub user or requested resource not found.',
        },
        { status: 404 }
      );
    }

    if (error.rateLimited) {
      return NextResponse.json(
        {
          error:
            'GitHub API rate limit reached. Please try again later or authenticate with GitHub.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': '60',
          },
        }
      );
    }

    if (error.status === 401) {
      return NextResponse.json(
        {
          error:
            'GitHub authentication failed. Please reconnect your GitHub account.',
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        error: 'Failed to fetch GitHub statistics.',
        details: error.message,
      },
      { status: error.status || 500 }
    );
  }
}
