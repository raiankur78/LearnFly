import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Play,
} from 'lucide-react';
import type { TopicLearningPlan } from '../../types/learnfly.ts';

interface RoadmapViewProps {
  activeTopic: TopicLearningPlan;
  onToggleModule: (moduleId: string) => void;
  onLaunchPractice: (moduleTitle: string) => void;
}

export function RoadmapView({
  activeTopic,
  onToggleModule,
  onLaunchPractice,
}: RoadmapViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(
    activeTopic.roadmapModules[0]?.id ?? null
  );

  const completedCount = activeTopic.roadmapModules.filter((m) => m.completed).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Learning Roadmap · {activeTopic.topicName}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            {activeTopic.skillLevel} Mastery Sequence
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Starting point: {activeTopic.recommendedStart}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-3 shrink-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">Roadmap Completion</p>
          <p className="font-mono text-lg font-bold tabular-nums text-slate-900 dark:text-white mt-0.5">
            {completedCount}/{activeTopic.roadmapModules.length} modules · {activeTopic.progressPercent}%
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {activeTopic.roadmapModules.map((mod) => {
          const isOpen = expandedId === mod.id;
          return (
            <div
              key={mod.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
            >
              <div className="p-5 sm:p-6 flex items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0">
                  <button
                    onClick={() => onToggleModule(mod.id)}
                    aria-label={mod.completed ? 'Mark incomplete' : 'Mark complete'}
                    className="mt-0.5 shrink-0 cursor-pointer"
                  >
                    {mod.completed ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                    ) : (
                      <Circle className="w-6 h-6 text-slate-300 dark:text-slate-600 hover:text-indigo-600" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                      Step {String(mod.stepNumber).padStart(2, '0')} · {mod.level} · {mod.estimatedMinutes} min
                    </p>
                    <h2
                      className={`font-display text-lg font-semibold mt-0.5 ${
                        mod.completed
                          ? 'text-slate-500 dark:text-slate-400 line-through'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {mod.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setExpandedId(isOpen ? null : mod.id)}
                  aria-label="Toggle module details"
                  className="p-2 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg cursor-pointer shrink-0"
                >
                  {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </button>
              </div>

              {isOpen && (
                <div className="px-6 pb-6 pt-4 border-t border-slate-100 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-800/40 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                        Learning Objectives
                      </p>
                      <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                        {mod.objectives.map((obj) => (
                          <li key={obj}>{obj}</li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                        Key Concepts Covered
                      </p>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        {mod.keyConcepts.join(' · ')}
                      </p>
                      {mod.practiceTask && (
                        <div className="mt-4">
                          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Applied Practice Task
                          </p>
                          <p className="text-sm text-slate-800 dark:text-slate-200">
                            {mod.practiceTask}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => onLaunchPractice(mod.title)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Run AI Practice Drill</span>
                    </button>
                    <button
                      onClick={() => onToggleModule(mod.id)}
                      className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {mod.completed ? 'Reopen Module' : 'Mark Complete'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
