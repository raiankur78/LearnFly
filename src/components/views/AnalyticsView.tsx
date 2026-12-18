import { Award, BookCheck, Clock, Flame } from 'lucide-react';
import type {
  AssessmentAttempt,
  TopicLearningPlan,
  UserProfile,
} from '../../types/learnfly.ts';

interface AnalyticsViewProps {
  profile: UserProfile;
  topics: TopicLearningPlan[];
  attempts: AssessmentAttempt[];
}

export function AnalyticsView({ profile, topics, attempts }: AnalyticsViewProps) {
  const totalModules = topics.reduce((acc, t) => acc + t.roadmapModules.length, 0);
  const completedModules = topics.reduce(
    (acc, t) => acc + t.roadmapModules.filter((m) => m.completed).length,
    0
  );
  const completedResources = topics.reduce(
    (acc, t) => acc + t.completedResourceIds.length,
    0
  );
  const overallProgress =
    totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

  const recentAttempts = [...attempts].slice(0, 8).reverse();

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
          Growth & Mastery Telemetry
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
          Progress & Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Track completed modules, quiz score trajectory, learning streaks, and level
          advancement across every topic.
        </p>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Overall Completion</span>
            <Award className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {overallProgress}%
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {completedModules}/{totalModules} modules done
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Resources Completed</span>
            <BookCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {completedResources}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Across {topics.length} active {topics.length === 1 ? 'topic' : 'topics'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {profile.streakDays}d
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            Goal: {profile.dailyGoalMinutes} min/day
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total Learning Time</span>
            <Clock className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white mt-2">
            {profile.totalLearningMinutes}m
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
            {attempts.length} diagnostic quizzes
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Topic Completion Bars */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-5">
            Topic Mastery & Skill Improvement
          </h2>
          <div className="space-y-5">
            {topics.map((t) => (
              <div key={t.id}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {t.topicName}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 ml-2">
                      {t.initialSkillLevel !== t.skillLevel
                        ? `${t.initialSkillLevel} -> ${t.skillLevel}`
                        : t.skillLevel}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
                    {t.progressPercent}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                    style={{ width: `${t.progressPercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Assessment Score Trajectory Bar Chart */}
        <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-1">
            Weighted Assessment Scores
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">
            Most recent diagnostic attempts across topics
          </p>

          {recentAttempts.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-sm text-slate-500">
              Complete an assessment to view score trends.
            </div>
          ) : (
            <div className="h-48 flex items-end gap-3 pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
              {recentAttempts.map((a) => {
                const h = Math.max(10, Math.min(100, a.weightedScore));
                return (
                  <div
                    key={a.id}
                    className="flex-1 flex flex-col items-center justify-end h-full min-w-0"
                  >
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-700 dark:text-slate-300 mb-1">
                      {a.weightedScore}%
                    </span>
                    <div
                      className="w-full max-w-[44px] rounded-t-md bg-indigo-600 dark:bg-indigo-500 transition-all"
                      style={{ height: `${h}%` }}
                      title={`${a.topicName}: ${a.weightedScore}% (${a.skillLevel})`}
                    />
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate w-full text-center mt-2">
                      {a.topicName}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
