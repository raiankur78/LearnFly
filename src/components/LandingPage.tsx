import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Layers,
  MessageSquareText,
  TrendingUp,
} from 'lucide-react';
import { LearnFlyLogo } from './LearnFlyLogo.tsx';
import type { SkillLevel } from '../types/learnfly.ts';

interface LandingPageProps {
  isAuthenticated: boolean;
  onGetStarted: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

const TRACK_EXAMPLES: Record<
  SkillLevel,
  {
    summary: string;
    focus: string;
    modules: string[];
    mentorTone: string;
  }
> = {
  Beginner: {
    summary: 'Builds clear mental models first and shields you from overwhelming jargon.',
    focus: 'Core syntax, everyday analogies, and guided micro-exercises.',
    modules: [
      '01. Introduction & Setup Basics',
      '02. Variables & Core Data Types',
      '03. Conditional Logic & Branching',
      '04. Loops & Simple Functions',
    ],
    mentorTone: 'Plain-language analogies with step-by-step hints before showing answers.',
  },
  Intermediate: {
    summary: 'Skips basic syntax drills and targets practical design patterns and debugging.',
    focus: 'Real-world modules, state management, and applied problem solving.',
    modules: [
      '01. Object-Oriented & Modular Structure',
      '02. File I/O & Exception Handling',
      '03. Data Structures & Standard Libraries',
      '04. Applied Multi-Step Project',
    ],
    mentorTone: 'Practical code trade-offs, common edge cases, and diagnostic checks.',
  },
  Advanced: {
    summary: 'Respects your mastery and jumps straight into internals, scale, and architecture.',
    focus: 'Concurrency, profiling, system design, and production-grade builds.',
    modules: [
      '01. Decorators, Closures & Metaprogramming',
      '02. Concurrency & Asynchronous Pipelines',
      '03. Memory Profiling & Bottleneck Tuning',
      '04. Production Architecture Capstone',
    ],
    mentorTone: 'Deep architectural reasoning, latency trade-offs, and rigorous reviews.',
  },
};

function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-slate-100 to-sky-50 dark:from-slate-800 dark:to-slate-900 text-slate-500 p-6 ${className}`}
      >
        <BookOpen className="w-8 h-8 text-indigo-600 mb-2" />
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({
  isAuthenticated,
  onGetStarted,
  onOpenAuth,
}: LandingPageProps) {
  const [previewLevel, setPreviewLevel] = useState<SkillLevel>('Beginner');
  const activeTrack = TRACK_EXAMPLES[previewLevel];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: Brand wordmark — 4 concise links — 1 primary CTA */}
      <header className="sticky top-0 z-30 bg-[#F8FAFC]/90 dark:bg-slate-950/90 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <LearnFlyLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#how-it-works"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#adaptive-tracks"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Adaptive Tracks
            </a>
            <a
              href="#topics"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Subjects
            </a>
            {!isAuthenticated && (
              <button
                onClick={() => onOpenAuth('login')}
                className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Log in
              </button>
            )}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isAuthenticated ? 'Open Dashboard' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-10 lg:pt-16 lg:pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-3">
                Learn Smarter. Grow Faster. Fly Higher.
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] text-balance">
                Your Skills. Your Pace. Your Learning Journey.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Stop drowning in advanced tutorials before you master the basics—or sitting
                through introductory lessons you outgrew years ago. LearnFly evaluates what
                you already know, maps your exact knowledge gaps, and builds a personalized
                learning roadmap.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isAuthenticated ? 'Go to Dashboard' : 'Start Free Assessment'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    onClick={() => onOpenAuth('signup')}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-800 dark:text-slate-200 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Sign up with Google
                  </button>
                )}
              </div>

              <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
                Assess · Understand · Personalize · Learn · Improve
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] lg:min-h-[400px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <ImageWithFallback
                  src="/src/assets/images/hero_learnfly_journey_1797577692394.jpg"
                  alt="Editorial illustration of a sunlit study workspace with ascending architectural steps"
                  className="w-full h-full object-cover"
                  fallbackTitle="Personalized Learning Journey"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Quantitative Strip below hero */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-200 dark:border-slate-800 pt-8">
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                5–8 min
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Adaptive baseline diagnostic per topic
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                3 Tiers
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Beginner, Intermediate, and Advanced calibration
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                10+ Tracks
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Core categories plus any custom topic
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                100% Verified
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Trusted resources separated from AI practice
              </p>
            </div>
          </div>
        </section>

        {/* How It Works - 3 Editorial Pillars */}
        <section
          id="how-it-works"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-16"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Designed to match your true starting line
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
                Every topic begins with a targeted calibration check so your study time goes
                only toward concepts that stretch your ability without causing burnout.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <article className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#F8FAFC] dark:bg-slate-900">
                <div className="aspect-[4/3] overflow-hidden border-b border-slate-200 dark:border-slate-800">
                  <ImageWithFallback
                    src="/src/assets/images/feature_adaptive_assessment_1797577692660.jpg"
                    alt="Adaptive assessment calibration compass illustration"
                    className="w-full h-full object-cover"
                    fallbackTitle="Dynamic Skill Assessment"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 mb-2">
                    <Compass className="w-4 h-4" />
                    <span>Step 01 · Calibrate</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    01. Progressive Skill Assessment
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Answer dynamically generated questions that scale from fundamentals to
                    architecture, with an honest “I don’t know” option so guessing never
                    skews your roadmap.
                  </p>
                </div>
              </article>

              <article className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#F8FAFC] dark:bg-slate-900">
                <div className="aspect-[4/3] overflow-hidden border-b border-slate-200 dark:border-slate-800">
                  <ImageWithFallback
                    src="/src/assets/images/feature_personalized_roadmap_1797577690471.jpg"
                    alt="Structured modular learning roadmap illustration"
                    className="w-full h-full object-cover"
                    fallbackTitle="Personalized Roadmap"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-sky-600 dark:text-sky-400 mb-2">
                    <Layers className="w-4 h-4" />
                    <span>Step 02 · Personalize</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    02. Level-Filtered Roadmap & Library
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Difficulty-weighted scoring isolates your strong areas and knowledge gaps,
                    then curates verified documentation, video tutorials, and mini projects
                    strictly matched to your level.
                  </p>
                </div>
              </article>

              <article className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-[#F8FAFC] dark:bg-slate-900">
                <div className="aspect-[4/3] overflow-hidden border-b border-slate-200 dark:border-slate-800">
                  <ImageWithFallback
                    src="/src/assets/images/feature_ai_mentor_1797577693561.jpg"
                    alt="AI learning mentor study prism and technical book illustration"
                    className="w-full h-full object-cover"
                    fallbackTitle="AI Learning Assistant"
                  />
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-violet-600 dark:text-violet-400 mb-2">
                    <MessageSquareText className="w-4 h-4" />
                    <span>Step 03 · Master</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    03. Socratic AI Mentor & Retakes
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Ask for plain-language analogies or deep technical dives depending on your
                    tier, request hints before answers, and retake assessments to unlock your
                    next level.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Interactive Adaptive Filtering Demo */}
        <section id="adaptive-tracks" className="py-16 max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                See how content adapts for Python Programming
              </h2>
              <p className="mt-3 text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Switch between skill tiers to inspect how LearnFly restructures your modules
                and mentor explanations so you stay in the optimal challenge zone.
              </p>

              <div
                className="mt-6 inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg"
                role="tablist"
                aria-label="Preview skill level track"
              >
                {(['Beginner', 'Intermediate', 'Advanced'] as SkillLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    role="tab"
                    aria-selected={previewLevel === lvl}
                    onClick={() => setPreviewLevel(lvl)}
                    className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      previewLevel === lvl
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Python Programming · {previewLevel} Track
                  </p>
                  <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white mt-0.5">
                    {activeTrack.summary}
                  </h3>
                </div>
                <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              </div>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                    Curated Roadmap Sequence
                  </p>
                  <ul className="space-y-2.5 text-sm text-slate-800 dark:text-slate-200">
                    {activeTrack.modules.map((mod) => (
                      <li
                        key={mod}
                        className="py-2 px-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/70 font-medium"
                      >
                        {mod}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Content Filter Focus
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {activeTrack.focus}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      AI Mentor Adaptation
                    </p>
                    <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      {activeTrack.mentorTone}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Supported Subjects */}
        <section
          id="topics"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-16"
        >
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Explore learning tracks across disciplines
                </h2>
                <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
                  Pick from core categories or enter any custom subject—each gets its own
                  independent assessment and roadmap.
                </p>
              </div>
              <button
                onClick={onGetStarted}
                className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Choose your topic</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { name: 'Programming', sample: 'Python · TypeScript · Algorithms' },
                { name: 'Web Development', sample: 'HTML/CSS · React · REST APIs' },
                { name: 'Artificial Intelligence', sample: 'LLMs · Prompting · Agents' },
                { name: 'Machine Learning', sample: 'Scikit-Learn · Neural Nets' },
                { name: 'Data Science', sample: 'SQL · Pandas · Statistics' },
                { name: 'Cybersecurity', sample: 'OWASP · IAM · Threat Modeling' },
                { name: 'UI/UX Design', sample: 'Design Systems · WCAG · Figma' },
                { name: 'Business & Marketing', sample: 'Product · Funnels · Growth' },
                { name: 'Communication Skills', sample: 'Tech Writing · Presentations' },
                { name: 'Custom Topic', sample: 'Any specialty you choose' },
              ].map((cat) => (
                <button
                  key={cat.name}
                  onClick={onGetStarted}
                  className="text-left p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer"
                >
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {cat.name}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {cat.sample}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-10 bg-[#F8FAFC] dark:bg-slate-950">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-4">
            <LearnFlyLogo />
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span>Your Skills. Your Pace. Your Learning Journey.</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-slate-800 dark:hover:text-slate-200">
              How It Works
            </a>
            <a href="#topics" className="hover:text-slate-800 dark:hover:text-slate-200">
              Subjects
            </a>
            {!isAuthenticated && (
              <button
                onClick={() => onOpenAuth('login')}
                className="hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                Log in
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
