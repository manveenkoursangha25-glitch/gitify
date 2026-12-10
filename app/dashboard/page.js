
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

export default function Dashboard() {
  const [username, setUsername] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState('dark');
  const [copied, setCopied] = useState(false);
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setUsername(params.get('username') || '');

    const savedTheme = localStorage.getItem('github-wrapped-theme');

    if (savedTheme === 'light' || savedTheme === 'dark') {
      setTheme(savedTheme);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('github-wrapped-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!username) return;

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

  const toggleTheme = () => {
    setTheme((current) =>
      current === 'dark' ? 'light' : 'dark'
    );
  };

  const downloadDashboard = async () => {
    const element = document.getElementById('wrapped-dashboard');

    if (!element) return;

    try {
      const image = await toPng(element, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor:
          theme === 'dark' ? '#080814' : '#f5f3ff',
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

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);

      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      alert('Unable to copy the link.');
    }
  };

  const shareOnX = () => {
    const message = `My Gitify ${selectedYear} is here! 🚀 Your GitHub story, on repeat.`;

    const url =
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}` +
      `&url=${encodeURIComponent(window.location.href)}`;

    window.open(url, '_blank', 'noopener,noreferrer');
  };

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

  const user = data?.user || {};
  const stats = data?.stats || {};

  const monthlyCommits = data?.monthlyCommits || [];
  const languages = data?.languages || [];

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

  return (
    <main
      className={`min-h-screen px-4 py-6 md:px-8 md:py-10 ${
        theme === 'dark' ? 'dark-theme' : 'light-theme'
      }`}
    >
      <div id="wrapped-dashboard" className="max-w-6xl mx-auto">

        {/* NAVIGATION */}
        <nav className="flex flex-wrap items-center justify-between gap-4 mb-12">
          <Link href="/" className="text-2xl font-extrabold tracking-tight">
            <span className="text-green-500">Git</span>
            <span>ify</span>
            <span className="text-green-500">.</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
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

        {/* MAIN DASHBOARD HEADING */}
        <section className="mb-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <p className="text-green-500 font-semibold tracking-widest text-sm uppercase mb-4">
                YOUR DEVELOPER JOURNEY
              </p>

              <h1 className="text-4xl md:text-6xl font-extrabold mb-4 tracking-tight">
                Your year on
                <span className="text-green-500"> Gitify.</span>
              </h1>

              <p className="secondary-text text-lg">
                Your GitHub story, on repeat. 🎧
              </p>

              <p className="secondary-text text-sm mt-3">
                Here's what your {selectedYear} looked like.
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
                className="text-green-500 hover:underline"
              >
                @{username}
              </a>

              <p className="secondary-text mt-3">
                Member since {joinedDate}
              </p>

              {user.bio && (
                <p className="secondary-text mt-2">{user.bio}</p>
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
                  language.percentage ?? language.percent ?? 0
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
                        className="h-full rounded-full bg-gradient-to-r from-green-500 to-emerald-400"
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
            <p className="text-green-500 text-sm font-semibold mb-3">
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
            <p className="text-green-500 text-sm font-semibold mb-3">
              YOUR DEVELOPER VIBE
            </p>

            <h3 className="text-3xl font-extrabold mb-2">
              {typeof stats.vibe === 'object' && stats.vibe !== null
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
            Your GitHub story, on repeat.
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
