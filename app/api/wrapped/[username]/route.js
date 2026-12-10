
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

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
