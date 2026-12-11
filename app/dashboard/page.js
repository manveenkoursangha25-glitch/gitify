
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import CountUp from 'react-countup';
import { toPng } from 'html-to-image';

const YearlyProgressChart = dynamic(
  () => import('@/components/YearlyProgressChart'),
  { ssr: false }
);

// ==========================================
// 7 GITIFY GRADIENT THEMES
// ==========================================

const gradientThemes = {
  aurora: {
    name: 'Aurora',
    dark: 'radial-gradient(at 15% 15%, #065f46 0%, transparent 50%), radial-gradient(at 85% 85%, #064e3b 0%, transparent 50%), linear-gradient(135deg, #020617, #052e16)',
    light: 'radial-gradient(at 15% 15%, #c5f5dc 0%, transparent 50%), radial-gradient(at 85% 85%, #c5e8d9 0%, transparent 50%), linear-gradient(135deg, #e6fff1, #d9f5e9)',
  },

  ocean: {
    name: 'Deep Ocean',
    dark: 'radial-gradient(at 15% 20%, #0369a1 0%, transparent 50%), radial-gradient(at 85% 80%, #1e40af 0%, transparent 50%), linear-gradient(135deg, #020617, #082f49)',
    light: 'radial-gradient(at 15% 20%, #c5e7ff 0%, transparent 50%), radial-gradient(at 85% 80%, #cbdcff 0%, transparent 50%), linear-gradient(135deg, #e4f5ff, #e5ebff)',
  },

  sunset: {
    name: 'Sunset',
    dark: 'radial-gradient(at 15% 15%, #ea580c 0%, transparent 50%), radial-gradient(at 85% 85%, #be123c 0%, transparent 50%), linear-gradient(135deg, #431407, #1e1b4b)',
    light: 'radial-gradient(at 15% 15%, #ffdab5 0%, transparent 50%), radial-gradient(at 85% 85%, #ffd0d9 0%, transparent 50%), linear-gradient(135deg, #fff0df, #ffe4ed)',
  },

  purple: {
    name: 'Cosmic Purple',
    dark: 'radial-gradient(at 15% 15%, #7e22ce 0%, transparent 50%), radial-gradient(at 85% 85%, #a21caf 0%, transparent 50%), linear-gradient(135deg, #0f172a, #2e1065)',
    light: 'radial-gradient(at 15% 15%, #dfc5ff 0%, transparent 50%), radial-gradient(at 85% 85%, #f0c9f4 0%, transparent 50%), linear-gradient(135deg, #f2e6ff, #fce8f8)',
  },

  rose: {
    name: 'Rose Gold',
    dark: 'radial-gradient(at 15% 15%, #be185d 0%, transparent 50%), radial-gradient(at 85% 85%, #9f1239 0%, transparent 50%), linear-gradient(135deg, #292524, #4c0519)',
    light: 'radial-gradient(at 15% 15%, #ffc9dc 0%, transparent 50%), radial-gradient(at 85% 85%, #f8d6ca 0%, transparent 50%), linear-gradient(135deg, #fff0f5, #ffe9df)',
  },

  midnight: {
    name: 'Midnight',
    dark: 'radial-gradient(at 15% 15%, #334155 0%, transparent 50%), radial-gradient(at 85% 85%, #1e293b 0%, transparent 50%), linear-gradient(135deg, #020617, #111827)',
    light: 'radial-gradient(at 15% 15%, #d4d8ed 0%, transparent 50%), radial-gradient(at 85% 85%, #cbd8e9 0%, transparent 50%), linear-gradient(135deg, #edf0fa, #e3edf7)',
  },

  neon: {
    name: 'Neon',
    dark: 'radial-gradient(at 15% 15%, #059669 0%, transparent 50%), radial-gradient(at 85% 85%, #6d28d9 0%, transparent 50%), linear-gradient(135deg, #020617, #052e2b)',
    light: 'radial-gradient(at 15% 15%, #c8f5dc 0%, transparent 50%), radial-gradient(at 85% 85%, #dfd0ff 0%, transparent 50%), linear-gradient(135deg, #e4fff2, #f0e8ff)',
  },
};

// ==========================================
// STAT CARD
// ==========================================

function StatCard({ title, value, description, icon }) {
  return (
    <div className="stat-card rounded-2xl border p-5">
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm secondary-text">{title}</p>
        <span className="text-2xl">{icon}</span>
      </div>

      <h3 className="text-3xl font-bold mb-2">
        <CountUp
          end={Number(value) || 0}
          duration={1.5}
          separator=","
        />
      </h3>

      <p className="text-xs secondary-text">{description}</p>
    </div>
  );
}

// ==========================================
// LOADING SCREEN
// ==========================================

function LoadingSkeleton() {
  return (
    <main className="min-h-screen bg-[#080814] text-white p-8">
      <div className="max-w-6xl mx-auto animate-pulse">
        <div className="h-10 w-64 bg-white/10 rounded mb-8" />
        <div className="h-48 bg-white/10 rounded-2xl mb-6" />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-36 bg-white/10 rounded-2xl"
            />
          ))}
        </div>
      </div>
    </main>
  );
}

// ==========================================
// MAIN DASHBOARD
// ==========================================

export default function Dashboard() {
  const [username, setUsername] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [theme, setTheme] = useState('dark');
  const [gradientTheme, setGradientTheme] = useState('aurora');
  const [copied, setCopied] = useState(false);

  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

  // ==========================================
  // LOAD SAVED SETTINGS
  // ==========================================

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    setUsername(params.get('username') || '');

    const savedTheme = localStorage.getItem(
      'github-wrapped-theme'
    );

    const savedGradient = localStorage.getItem(
      'gitify-gradient'
    );

    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
    }

    if (savedGradient && gradientThemes[savedGradient]) {
      setGradientTheme(savedGradient);
    }
  }, []);

  // Save light/dark mode
  useEffect(() => {
    localStorage.setItem('github-wrapped-theme', theme);
  }, [theme]);

  // Save selected gradient
  useEffect(() => {
    localStorage.setItem('gitify-gradient', gradientTheme);
  }, [gradientTheme]);

  // ==========================================
  // FETCH GITHUB DATA
  // ==========================================

  useEffect(() => {
    if (!username) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchDashboard() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch(
          `/api/wrapped/${encodeURIComponent(username)}?year=${selectedYear}`
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || 'Unable to fetch GitHub data.'
          );
        }

        if (!cancelled) {
          setData(result);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Something went wrong.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchDashboard();

    return () => {
      cancelled = true;
    };
  }, [username, selectedYear]);

  // ==========================================
  // THEME CONTROLS
  // ==========================================

  const toggleTheme = () => {
    setTheme((current) =>
      current === 'dark' ? 'light' : 'dark'
    );
  };

  const handleGradientChange = (event) => {
    setGradientTheme(event.target.value);
  };

  // ==========================================
  // DOWNLOAD DASHBOARD
  // ==========================================

  const downloadDashboard = async () => {
    const element = document.getElementById('wrapped-dashboard');

    if (!element) return;

    try {
      const activeGradient =
        gradientThemes[gradientTheme] || gradientThemes.aurora;

      const background =
        theme === 'dark'
          ? activeGradient.dark
          : activeGradient.light;

      const image = await toPng(element, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: theme === 'dark' ? '#080814' : '#f5f3ff',
        style: {
          background,
        },
      });

      const link = document.createElement('a');
      link.download = `${username}-gitify-${selectedYear}.png`;
      link.href = image;
      link.click();
    } catch (err) {
      console.error('Download error:', err);
      alert('Unable to download the dashboard.');
    }
  };

  // ==========================================
  // COPY LINK
  // ==========================================

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        window.location.href
      );

      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      alert('Unable to copy the link.');
    }
  };

  // ==========================================
  // SHARE ON X
  // ==========================================

  const shareOnX = () => {
    const message =
      `Check out my Gitify ${selectedYear} developer story! 🚀`;

    const url =
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}` +
      `&url=${encodeURIComponent(window.location.href)}`;

    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // ==========================================
  // LOADING / ERROR STATES
  // ==========================================

  if (!username && !error) {
    return <LoadingSkeleton />;
  }

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#080814] text-white flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <div className="text-5xl mb-5">⚠️</div>

          <h1 className="text-2xl font-bold mb-3">
            Something went wrong
          </h1>

          <p className="text-gray-400 mb-6">{error}</p>

          <Link
            href="/"
            className="inline-block bg-green-600 hover:bg-green-700 px-6 py-3 rounded-xl text-white"
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  // ==========================================
  // PREPARE DATA
  // ==========================================

  const user = data?.user || {};
  const stats = data?.stats || {};

  const monthlyCommits = Array.isArray(data?.monthlyCommits)
    ? data.monthlyCommits
    : [];

  // Supports both the wrapped API response and analytics API shape.
  const hourlyActivity = Array.isArray(data?.hourlyActivity)
    ? data.hourlyActivity
    : Array.isArray(data?.run?.hourlyActivity)
      ? data.run.hourlyActivity
      : [];

  const languages = Array.isArray(data?.languages)
    ? data.languages
    : [];

  const totalCommits = stats.totalCommits || 0;
  const totalRepos = stats.totalRepos || 0;
  const totalStars = stats.totalStars || 0;
  const totalPRs = stats.totalPRs || 0;
  const totalIssues = stats.totalIssues || 0;

  const userLevel = stats.userLevel;

  const levelName =
    typeof userLevel === 'object' && userLevel !== null
      ? userLevel.level || 'Developer'
      : userLevel || 'Developer';

  const levelIcon =
    typeof userLevel === 'object' && userLevel !== null
      ? userLevel.icon || '🚀'
      : '🚀';

  const levelColor =
    typeof userLevel === 'object' && userLevel !== null
      ? userLevel.color || '#22c55e'
      : '#22c55e';

  const levelBadge =
    typeof userLevel === 'object' && userLevel !== null
      ? userLevel.badge
      : null;

  const joinedDate = user.joinedDate
    ? new Date(user.joinedDate).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : 'Unknown';

  const yearOptions = Array.from(
    { length: new Date().getFullYear() - 2007 },
    (_, index) => new Date().getFullYear() - index
  );

  // ==========================================
  // HOURLY ACTIVITY CALCULATIONS
  // ==========================================

  const hourlyCounts = Array.from({ length: 24 }, (_, hour) => {
    const activity = hourlyActivity.find(
      (item) => Number(item.hour_number) === hour
    );

    return {
      hour,
      commits: Number(activity?.commit_count || 0),
    };
  });

  const maxHourlyCommits = Math.max(
    1,
    ...hourlyCounts.map((item) => item.commits)
  );

  const totalHourlyCommits = hourlyCounts.reduce(
    (sum, item) => sum + item.commits,
    0
  );

  const calculatedMostActiveHour = hourlyCounts.reduce(
    (best, current) =>
      current.commits > best.commits ? current : best,
    { hour: 0, commits: 0 }
  );

  const mostActiveHour =
    stats.mostActiveHour !== undefined &&
    stats.mostActiveHour !== null
      ? Number(stats.mostActiveHour)
      : calculatedMostActiveHour.commits > 0
        ? calculatedMostActiveHour.hour
        : null;

  // ==========================================
  // BACKGROUND SELECTION
  // ==========================================

  const activeGradient =
    gradientThemes[gradientTheme] || gradientThemes.aurora;

  const selectedBackground =
    theme === 'dark'
      ? activeGradient.dark
      : activeGradient.light;

  // ==========================================
  // DASHBOARD UI
  // ==========================================

  return (
    <main
      className={`min-h-screen px-4 py-6 md:px-8 md:py-10 ${
        theme === 'dark' ? 'dark-theme' : 'light-theme'
      }`}
    >
     <div
  id="wrapped-dashboard"
  className="max-w-6xl mx-auto rounded-3xl p-3 md:p-5"
  style={{
    backgroundImage: selectedBackground,
    backgroundAttachment: 'scroll',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    color: theme === 'dark' ? '#ffffff' : '#352746',
  }}
>
    

        {/* NAVIGATION */}

        <nav className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <Link
            href="/"
            className="text-xl font-extrabold tracking-tight"
          >
            <span className="text-green-500">Git</span>
            <span>ify</span>
            <span className="text-green-500">.</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">🎨</span>

              <select
                value={gradientTheme}
                onChange={handleGradientChange}
                className="action-button px-3 py-2.5 rounded-xl text-sm border cursor-pointer"
                aria-label="Choose gradient theme"
              >
                {Object.entries(gradientThemes).map(
                  ([key, gradient]) => (
                    <option key={key} value={key}>
                      {gradient.name}
                    </option>
                  )
                )}
              </select>
            </div>

            <button
              onClick={toggleTheme}
              className="action-button px-4 py-2.5 rounded-xl text-sm border"
            >
              {theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>

            <button
              onClick={copyLink}
              className="action-button px-4 py-2.5 rounded-xl text-sm border"
            >
              {copied ? '✓ Copied!' : '🔗 Copy Link'}
            </button>

            <button
              onClick={shareOnX}
              className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 rounded-xl text-sm"
            >
              Share on X
            </button>

            <button
              onClick={downloadDashboard}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-xl text-sm"
            >
              ↓ Download
            </button>
          </div>
        </nav>

        {/* HEADER */}

        <section className="mb-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div>
              <p className="text-green-400 font-semibold tracking-widest text-sm uppercase mb-3">
                Your developer journey
              </p>

              <h1 className="text-4xl md:text-6xl font-extrabold mb-3">
                Your year on
                <span className="text-green-400"> Gitify.</span>
              </h1>

              <p className="secondary-text">
                Your GitHub story, on repeat. 🎧
              </p>
            </div>

            <div>
              <label
                htmlFor="year-select"
                className="block text-sm secondary-text mb-2"
              >
                Select year
              </label>

              <select
                id="year-select"
                value={selectedYear}
                onChange={(event) =>
                  setSelectedYear(Number(event.target.value))
                }
                className="year-select rounded-xl px-4 py-3 border"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* PROFILE */}

        <section className="profile-card rounded-3xl p-6 md:p-8 mb-8 border">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <img
              src={
                user.avatar ||
                `https://github.com/${encodeURIComponent(username)}.png`
              }
              alt="GitHub profile"
              className="w-28 h-28 rounded-full border-4 border-green-500 object-cover"
            />

            <div className="text-center sm:text-left flex-1">
              <h2 className="text-3xl font-bold mb-2">
                {user.name || username}
              </h2>

              <a
                href={`https://github.com/${encodeURIComponent(username)}`}
                target="_blank"
                rel="noreferrer"
                className="text-green-400 hover:underline"
              >
                @{username}
              </a>

              <p className="secondary-text mt-3">
                Member since {joinedDate}
              </p>

              {user.bio && (
                <p className="secondary-text mt-2">
                  {user.bio}
                </p>
              )}
            </div>

            <div
              className="text-center rounded-2xl border p-5"
              style={{
                backgroundColor: `${levelColor}18`,
                borderColor: levelColor,
              }}
            >
              <p className="text-sm secondary-text mb-2">
                Developer level
              </p>

              <p
                className="text-3xl font-extrabold"
                style={{ color: levelColor }}
              >
                {levelIcon} {levelName}
              </p>

              {levelBadge && (
                <p className="text-xs secondary-text mt-2">
                  {levelBadge}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* STATISTICS */}

        <section className="mb-10">
          <div className="mb-5">
            <h2 className="text-2xl font-bold">
              Your year in numbers
            </h2>

            <p className="secondary-text text-sm mt-1">
              Your GitHub activity at a glance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <StatCard
              title="Total Commits"
              value={totalCommits}
              description="Commits counted by the API"
              icon="💻"
            />

            <StatCard
              title="Repositories"
              value={totalRepos}
              description="Repositories included in the data"
              icon="📁"
            />

            <StatCard
              title="Stars Earned"
              value={totalStars}
              description="Stars on your repositories"
              icon="⭐"
            />

            <StatCard
              title="Pull Requests"
              value={totalPRs}
              description="Pull requests counted"
              icon="🔀"
            />

            <StatCard
              title="Issues"
              value={totalIssues}
              description="Issues counted"
              icon="🐛"
            />

            <StatCard
              title="Longest Streak"
              value={stats.longestStreak || 0}
              description="Days (check backend calculation)"
              icon="🔥"
            />
          </div>
        </section>

        {/* MONTHLY ACTIVITY */}

        <section className="dashboard-panel rounded-3xl p-6 md:p-8 border mb-8">
          <h2 className="text-2xl font-bold mb-2">
            Your coding activity
          </h2>

          <p className="secondary-text text-sm mb-6">
            Monthly commit activity for {selectedYear}.
          </p>

          {monthlyCommits.length > 0 ? (
            <YearlyProgressChart
              monthlyCommits={monthlyCommits}
            />
          ) : (
            <p className="secondary-text py-12 text-center">
              No monthly activity data available.
            </p>
          )}
        </section>

        {/* HOURLY CODING ACTIVITY */}

        <section className="dashboard-panel rounded-3xl p-6 md:p-8 border mb-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold mb-2">
              Your hourly coding activity
            </h2>

            <p className="secondary-text text-sm">
              Discover when you were most active during {selectedYear}.
            </p>
          </div>

          {hourlyActivity.length > 0 ? (
            <>
              <div className="flex items-end gap-1 sm:gap-2 h-56">
                {hourlyCounts.map(({ hour, commits }) => {
                  const height =
                    (commits / maxHourlyCommits) * 100;

                  return (
                    <div
                      key={hour}
                      className="flex-1 flex flex-col items-center justify-end h-full group"
                      title={`${String(hour).padStart(2, '0')}:00 — ${commits} commits`}
                    >
                      <span className="text-[10px] secondary-text mb-2 opacity-0 group-hover:opacity-100">
                        {commits}
                      </span>

                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-green-600 to-emerald-300 transition-all duration-300 group-hover:from-green-400 group-hover:to-lime-300"
                        style={{
                          height: `${height}%`,
                          minHeight: commits > 0 ? '4px' : '0px',
                        }}
                      />
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between mt-3 text-xs secondary-text">
                <span>12 AM</span>
                <span>6 AM</span>
                <span>12 PM</span>
                <span>6 PM</span>
                <span>11 PM</span>
              </div>

              <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border p-4">
                  <p className="text-sm secondary-text mb-2">
                    Total hourly commits
                  </p>

                  <h3 className="text-2xl font-bold">
                    {totalHourlyCommits.toLocaleString()}
                  </h3>
                </div>

                <div className="rounded-2xl border p-4">
                  <p className="text-sm secondary-text mb-2">
                    Most productive hour
                  </p>

                  <h3 className="text-2xl font-bold text-green-400">
                    {mostActiveHour !== null
                      ? `${String(mostActiveHour).padStart(2, '0')}:00`
                      : '--'}
                  </h3>
                </div>
              </div>
            </>
          ) : (
            <p className="secondary-text text-center py-12">
              No hourly activity data available.
            </p>
          )}
        </section>

        {/* PROGRAMMING LANGUAGES */}

        <section className="dashboard-panel rounded-3xl p-6 md:p-8 border mb-8">
          <h2 className="text-2xl font-bold mb-2">
            Your favourite languages
          </h2>

          <p className="secondary-text text-sm mb-6">
            Languages detected in your repositories.
          </p>

          {languages.length > 0 ? (
            <div className="space-y-5">
              {languages.slice(0, 6).map((language, index) => {
                const percentage = Number(
                  language.percentage ??
                  language.percent ??
                  0
                );

                return (
                  <div key={language.name || index}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="font-medium">
                        {language.name || 'Unknown'}
                      </span>

                      <span className="secondary-text">
                        {percentage.toFixed(1)}%
                      </span>
                    </div>

                    <div className="language-track rounded-full h-3 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-green-500 to-emerald-300"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(100, percentage)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="secondary-text">
              No language data available.
            </p>
          )}
        </section>

        {/* DEVELOPER HIGHLIGHTS */}

        <section className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
          <div className="dashboard-panel rounded-3xl p-6 border">
            <p className="text-green-400 text-sm font-semibold mb-3">
              YOUR MOST ACTIVE HOUR
            </p>

            <h3 className="text-4xl font-extrabold mb-2">
              {stats.mostActiveHour ?? '--'}
            </h3>

            <p className="secondary-text">
              Your peak coding hour based on available commit data.
            </p>
          </div>

          <div className="dashboard-panel rounded-3xl p-6 border">
            <p className="text-green-400 text-sm font-semibold mb-3">
              YOUR DEVELOPER VIBE
            </p>

            <h3 className="text-3xl font-extrabold mb-2">
              {typeof stats.vibe === 'object' &&
              stats.vibe !== null
                ? stats.vibe.label || 'The Builder'
                : stats.vibe || 'The Builder'}
            </h3>

            <p className="secondary-text">
              A fun label based on your GitHub activity.
            </p>
          </div>
        </section>

        {/* FOOTER */}

        <footer className="border-t footer-border pt-6 pb-10 text-center">
          <p className="secondary-text text-sm">
            Made with 💚 for developers · Gitify {selectedYear}
          </p>

          <p className="secondary-text text-xs mt-2">
            Metrics depend on the GitHub data available to this app
            and may not represent every contribution.
          </p>
        </footer>

      </div>
    </main>
  );
}
