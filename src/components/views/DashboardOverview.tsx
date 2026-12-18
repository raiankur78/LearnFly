import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  MessageSquareText,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import type {
  LearningResource,
  RoadmapModule,
  TopicLearningPlan,
  UserProfile,
} from '../../types/learnfly.ts';
import { SkillGauge } from '../SkillGauge.tsx';

interface DashboardOverviewProps {
  profile: UserProfile;
  activeTopic: TopicLearningPlan;
  allTopics: TopicLearningPlan[];
  searchQuery: string;
  onSelectTopic: (topicId: string) => void;
  onNavigate: (tab: string) => void;
  onToggleModule: (moduleId: string) => void;
  onToggleResource: (resourceId: string) => void;
  onLaunchPractice: (moduleTitle: string) => void;
  onRetakeAssessment: () => void;
  onStartNewTopic: () => void;
}

export function DashboardOverview({
  profile,
  activeTopic,
  allTopics,
  searchQuery,
  onSelectTopic,
  onNavigate,
  onToggleModule,
  onToggleResource,
  onLaunchPractice,
  onRetakeAssessment,
  onStartNewTopic,
}: DashboardOverviewProps) {
  const nextModule: RoadmapModule | undefined =
    activeTopic.roadmapModules.find((m) => !m.completed) ?? activeTopic.roadmapModules[0];

  const completedModules = activeTopic.roadmapModules.filter((m) => m.completed).length;

  const q = searchQuery.trim().toLowerCase();
  const filteredResources: LearningResource[] = activeTopic.recommendedResources
    .filter((r) => {
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.contentType.toLowerCase().includes(q)
      );
    })
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {activeTopic.category} · Active Track
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            Welcome back, {profile.displayName.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Studying <span className="font-semibold text-slate-900 dark:text-white">{activeTopic.topicName}</span> at the{' '}
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">{activeTopic.skillLevel}</span> tier.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onRetakeAssessment}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-200 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Retake Assessment</span>
          </button>
          <button
            onClick={onStartNewTopic}
            className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Add New Topic</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Topic Switcher Strip if multiple topics exist */}
      {allTopics.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0 mr-1">
            Your Topics:
          </span>
          {allTopics.map((topic) => {
            const active = topic.id === activeTopic.id;
            return (
              <button
                key={topic.id}
                onClick={() => onSelectTopic(topic.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {topic.topicName} ({topic.skillLevel})
              </button>
            );
          })}
        </div>
      )}

      {/* Top Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <SkillGauge
            level={activeTopic.skillLevel}
            scorePercent={activeTopic.latestScorePercent}
            size="sm"
          />
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Topic Progress</span>
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {activeTopic.progressPercent}%
            </p>
            <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-indigo-600 transition-all duration-300"
                style={{ width: `${activeTopic.progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 tabular-nums">
              {completedModules} of {activeTopic.roadmapModules.length} modules completed
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {profile.streakDays} {profile.streakDays === 1 ? 'Day' : 'Days'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
              Daily goal: {profile.dailyGoalMinutes} min
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Time Invested</span>
            <Clock className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {activeTopic.timeSpentMinutes} min
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 tabular-nums">
              Total platform time: {profile.totalLearningMinutes} min
            </p>
          </div>
        </div>
      </div>

      {/* Continue Learning + Knowledge Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Continue Learning Spotlight */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                Continue Learning · Recommended Next Step
              </span>
              {nextModule && (
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Module {String(nextModule.stepNumber).padStart(2, '0')} · {nextModule.estimatedMinutes} min
                </span>
              )}
            </div>
            {nextModule ? (
              <>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {nextModule.title}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {nextModule.description}
                </p>
                {nextModule.practiceTask && (
                  <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Hands-On Task
                    </p>
                    <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">
                      {nextModule.practiceTask}
                    </p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400">
                You have completed every module in this track. Retake the assessment to advance!
              </p>
            )}
          </div>

          {nextModule && (
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
              <button
                onClick={() => onLaunchPractice(nextModule.title)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Start Practice Drill</span>
              </button>
              <button
                onClick={() => onToggleModule(nextModule.id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-800 dark:text-slate-200 text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{nextModule.completed ? 'Completed' : 'Mark Module Complete'}</span>
              </button>
              <button
                onClick={() => onNavigate('assistant')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4" />
                <span>Ask AI Mentor</span>
              </button>
            </div>
          )}
        </div>

        {/* Knowledge Gaps & Recommended Starting Point */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-slate-900 dark:text-white font-display text-base font-semibold mb-3">
              <Target className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h2>Focus Areas & Knowledge Gaps</h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 leading-relaxed">
              {activeTopic.assessmentSummary}
            </p>
            <div className="space-y-2">
              {activeTopic.weakAreas.map((gap) => (
                <div
                  key={gap}
                  className="flex items-center justify-between py-2 px-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 text-sm text-slate-800 dark:text-slate-200"
                >
                  <span>{gap}</span>
                  <button
                    onClick={() => onLaunchPractice(gap)}
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap ml-3"
                  >
                    Drill
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => onNavigate('roadmap')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <span>View full {activeTopic.roadmapModules.length}-step roadmap</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Personalized Resource Preview */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Recommended for Your {activeTopic.skillLevel} Level
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Filtered from verified external curricula and interactive AI practice exercises.
            </p>
          </div>
          <button
            onClick={() => onNavigate('learning')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open full library</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredResources.map((res) => {
            const isDone = activeTopic.completedResourceIds.includes(res.id);
            return (
              <div
                key={res.id}
                className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                    <span>
                      {res.contentType} · {res.estimatedMinutes} min ·{' '}
                      {res.origin === 'curated' ? `Verified (${res.sourceName})` : 'AI Practice'}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {res.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {res.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200/70 dark:border-slate-700/70">
                  <button
                    onClick={() => onToggleResource(res.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                      isDone
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isDone ? 'Completed' : 'Mark complete'}</span>
                  </button>

                  {res.origin === 'curated' ? (
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      <span>Open resource</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      onClick={() => onLaunchPractice(res.title)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      <span>Launch exercise</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
