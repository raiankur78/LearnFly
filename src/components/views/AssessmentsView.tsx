import { ArrowRight, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { AssessmentAttempt, TopicLearningPlan } from '../../types/learnfly.ts';
import { SkillGauge } from '../SkillGauge.tsx';

interface AssessmentsViewProps {
  topics: TopicLearningPlan[];
  attempts: AssessmentAttempt[];
  onRetakeTopic: (topic: TopicLearningPlan) => void;
  onDeleteTopic: (topicId: string) => void;
  onOpenTopic: (topicId: string) => void;
  onStartNewTopic: () => void;
}

export function AssessmentsView({
  topics,
  attempts,
  onRetakeTopic,
  onDeleteTopic,
  onOpenTopic,
  onStartNewTopic,
}: AssessmentsViewProps) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Skill Calibration & Re-Evaluation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            Assessments
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Retake any topic assessment anytime to measure skill growth and unlock higher-tier
            resources.
          </p>
        </div>

        <button
          onClick={onStartNewTopic}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Assess New Topic</span>
        </button>
      </div>

      {/* Topic Assessment Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {topics.map((topic) => (
          <div
            key={topic.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {topic.category} · {topic.assessmentsCount} attempt
                    {topic.assessmentsCount === 1 ? '' : 's'}
                  </p>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {topic.topicName}
                  </h2>
                </div>
                {topics.length > 1 && (
                  <button
                    onClick={() => onDeleteTopic(topic.id)}
                    aria-label={`Remove ${topic.topicName}`}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="mt-4">
                <SkillGauge
                  level={topic.skillLevel}
                  scorePercent={topic.latestScorePercent}
                  size="sm"
                />
              </div>

              <p className="mt-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Initial level: <span className="font-semibold">{topic.initialSkillLevel}</span> ·
                Current level: <span className="font-semibold">{topic.skillLevel}</span> · Gaps:{' '}
                {topic.weakAreas.slice(0, 3).join(', ') || 'None detected'}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                onClick={() => onOpenTopic(topic.id)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => onRetakeTopic(topic)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake Assessment</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Assessment History Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Completed Assessment History
          </h2>
        </div>
        {attempts.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No completed assessments recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-6 font-semibold">Topic</th>
                  <th className="py-3 px-4 font-semibold">Detected Level</th>
                  <th className="py-3 px-4 font-semibold text-right">Raw Score</th>
                  <th className="py-3 px-4 font-semibold text-right">Weighted</th>
                  <th className="py-3 px-6 font-semibold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-6 font-medium text-slate-900 dark:text-white">
                      {a.topicName}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {a.skillLevel}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {a.correctCount}/{a.totalQuestions} ({a.scorePercent}%)
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
                      {a.weightedScore}%
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {a.createdAtMs ? new Date(a.createdAtMs).toLocaleDateString() : 'Today'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
