import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Layers,
} from 'lucide-react';
import type {
  LearningResource,
  ResourceContentType,
  TopicLearningPlan,
} from '../../types/learnfly.ts';

interface ResourcesViewProps {
  activeTopic: TopicLearningPlan;
  searchQuery: string;
  onToggleResource: (resourceId: string) => void;
  onLaunchPractice: (title: string) => void;
}

const FORMAT_FILTERS: Array<'All' | ResourceContentType> = [
  'All',
  'Documentation',
  'YouTube Tutorial',
  'Interactive Platform',
  'Article & Blog',
  'Practice Exercise',
  'Mini Project',
  'PDF Guide',
];

export function ResourcesView({
  activeTopic,
  searchQuery,
  onToggleResource,
  onLaunchPractice,
}: ResourcesViewProps) {
  const [formatFilter, setFormatFilter] = useState<'All' | ResourceContentType>('All');
  const [originFilter, setOriginFilter] = useState<'all' | 'curated' | 'ai-tailored'>('all');

  const q = searchQuery.trim().toLowerCase();

  const matches = (res: LearningResource) => {
    if (formatFilter !== 'All' && res.contentType !== formatFilter) return false;
    if (originFilter !== 'all' && res.origin !== originFilter) return false;
    if (!q) return true;
    return (
      res.title.toLowerCase().includes(q) ||
      res.description.toLowerCase().includes(q) ||
      res.sourceName.toLowerCase().includes(q) ||
      res.objectives.some((o) => o.toLowerCase().includes(q))
    );
  };

  const curatedList = activeTopic.recommendedResources.filter(
    (r) => r.origin === 'curated' && matches(r)
  );
  const aiList = activeTopic.recommendedResources.filter(
    (r) => r.origin === 'ai-tailored' && matches(r)
  );

  const renderCard = (res: LearningResource) => {
    const isCompleted = activeTopic.completedResourceIds.includes(res.id);
    return (
      <div
        key={res.id}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-4"
      >
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
            {res.contentType} · {res.skillLevel} · {res.estimatedMinutes} min ·{' '}
            {res.origin === 'curated' ? res.sourceName : 'AI-Tailored'}
          </p>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {res.title}
          </h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {res.description}
          </p>

          {res.objectives.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                Learning Objectives
              </p>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc list-inside">
                {res.objectives.map((obj) => (
                  <li key={obj}>{obj}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={() => onToggleResource(res.id)}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
              isCompleted
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isCompleted ? 'Completed' : 'Mark Completed'}</span>
          </button>

          {res.origin === 'curated' ? (
            <a
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-xs font-semibold rounded-lg transition-colors"
            >
              <span>Open Resource</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <button
              onClick={() => onLaunchPractice(res.title)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <span>Launch Interactive Drill</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            My Learning · {activeTopic.topicName} ({activeTopic.skillLevel})
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
            Curated & Personalized Resources
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every resource is filtered to match your {activeTopic.skillLevel.toLowerCase()} level and
            target your assessment gaps.
          </p>
        </div>

        {/* Origin segmented control */}
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg self-start">
          {[
            { id: 'all', label: 'All Sources' },
            { id: 'curated', label: 'Verified Library' },
            { id: 'ai-tailored', label: 'AI Practice' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setOriginFilter(tab.id as 'all' | 'curated' | 'ai-tailored')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                originFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Format Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {FORMAT_FILTERS.map((fmt) => {
          const active = formatFilter === fmt;
          return (
            <button
              key={fmt}
              onClick={() => setFormatFilter(fmt)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              {fmt}
            </button>
          );
        })}
      </div>

      {/* Verified Curated Resources */}
      {(originFilter === 'all' || originFilter === 'curated') && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Verified Curated Library ({curatedList.length})
            </h2>
          </div>
          {curatedList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {curatedList.map(renderCard)}
            </div>
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500">
              No curated resources match your current filter.
            </div>
          )}
        </section>
      )}

      {/* AI-Tailored Practice & Mini Projects */}
      {(originFilter === 'all' || originFilter === 'ai-tailored') && (
        <section>
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              AI-Generated Exercises & Mini Projects ({aiList.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dynamically built around your knowledge gaps and completed interactively inside LearnFly.
            </p>
          </div>
          {aiList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {aiList.map(renderCard)}
            </div>
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-500">
              No AI-tailored exercises match your current filter.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
