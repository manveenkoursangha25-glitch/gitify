
'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmedUsername = username.trim();

    if (!trimmedUsername) {
      setError('Please enter your GitHub username.');
      return;
    }

    setError('');

    router.push(
      `/dashboard?username=${encodeURIComponent(trimmedUsername)}`
    );
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#080b0a] text-white flex flex-col">

      {/* BACKGROUND EFFECTS */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-green-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px]" />
        <div className="absolute -bottom-40 left-1/3 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px]" />

        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)',
            backgroundSize: '50px 50px',
          }}
        />
      </div>

      {/* NAVBAR */}
      <nav className="relative z-10 w-full max-w-7xl mx-auto px-6 py-7 flex items-center justify-between">
        <a href="/" className="text-2xl font-extrabold tracking-tight">
          <span className="text-green-500">Git</span>
          <span>ify</span>
          <span className="text-green-500">.</span>
        </a>

        <a
          href="https://github.com/manveenkoursangha25-glitch/gitify"
          target="_blank"
          rel="noreferrer"
          className="text-sm text-gray-400 hover:text-green-400 transition-colors"
        >
          View on GitHub ↗
        </a>
      </nav>

      {/* HERO */}
      <section className="relative z-10 flex-1 flex items-center justify-center px-5 py-16">
        <div className="w-full max-w-4xl mx-auto text-center">

          {/* BADGE */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-green-500/20 bg-green-500/10 text-green-400 text-xs sm:text-sm font-medium mb-9">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            YOUR GITHUB STORY STARTS HERE
          </div>

          {/* MAIN HEADING */}
          <h1 className="text-5xl sm:text-6xl md:text-8xl font-extrabold tracking-tight leading-tight mb-7">
            Your GitHub
            <br />
            story, on
            <span className="text-green-500"> repeat.</span>
          </h1>

          {/* DESCRIPTION */}
          <p className="max-w-2xl mx-auto text-gray-400 text-base sm:text-lg md:text-xl leading-relaxed mb-10">
            Every commit has a story. Discover your coding personality,
            explore your developer journey, and see your GitHub year
            come to life with Gitify.
          </p>

          {/* USERNAME FORM */}
          <form
            onSubmit={handleSubmit}
            className="max-w-xl mx-auto"
          >
            <div className="flex flex-col sm:flex-row gap-3 p-2 rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl shadow-2xl shadow-green-950/20">

              <div className="flex-1 flex items-center gap-3 px-4">
                <span className="text-gray-400 text-xl">@</span>

                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your GitHub username"
                  aria-label="GitHub username"
                  autoComplete="off"
                  className="w-full py-3 bg-transparent text-white placeholder:text-gray-500 outline-none text-sm sm:text-base"
                />
              </div>

              <button
                type="submit"
                className="px-7 py-4 rounded-xl bg-green-500 hover:bg-green-400 text-black font-bold text-sm sm:text-base transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                Generate my Gitify →
              </button>
            </div>

            {error && (
              <p className="text-red-400 text-sm mt-3">
                {error}
              </p>
            )}
          </form>

          {/* SMALL NOTE */}
          <p className="text-gray-500 text-xs mt-5">
            No complicated setup. Just your GitHub username. ✨
          </p>

          {/* FEATURE CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-20 text-left">

            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 hover:border-green-500/40 transition-colors">
              <div className="text-3xl mb-4">💻</div>
              <h3 className="font-bold text-white mb-2">
                Your Coding Year
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Explore commits, repositories, and your yearly coding activity.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 hover:border-green-500/40 transition-colors">
              <div className="text-3xl mb-4">🎧</div>
              <h3 className="font-bold text-white mb-2">
                Your Developer Vibe
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Discover your developer personality through your GitHub activity.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 hover:border-green-500/40 transition-colors">
              <div className="text-3xl mb-4">📊</div>
              <h3 className="font-bold text-white mb-2">
                Your Stats
              </h3>
              <p className="text-sm text-gray-400 leading-relaxed">
                Visualize your languages, stars, pull requests, and more.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/10 px-6 py-7 text-center">
        <p className="text-sm text-gray-500">
          Made with <span className="text-green-500">💚</span> for developers.
          {' '}© {new Date().getFullYear()} Gitify.
        </p>
        <p className="text-xs text-gray-600 mt-2">
          Your GitHub story, on repeat.
        </p>
      </footer>

    </main>
  );
}
