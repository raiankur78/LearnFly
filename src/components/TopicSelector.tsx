import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  Code2,
  Compass,
  Globe,
  MessageSquare,
  Palette,
  Cpu,
  Shield,
} from 'lucide-react';
import { TOPIC_CATEGORIES } from '../data/curatedResources.ts';
import type { TopicCategory } from '../types/learnfly.ts';

interface TopicSelectorProps {
  onSelectTopic: (topicName: string, category: TopicCategory) => void;
  onCancel?: () => void;
  hasExistingTopics: boolean;
}

const CATEGORY_ICONS: Record<TopicCategory, typeof Code2> = {
  Programming: Code2,
  'Web Development': Globe,
  'Artificial Intelligence': Bot,
  'Machine Learning': Cpu,
  'Data Science': BarChart3,
  Cybersecurity: Shield,
  'UI/UX Design': Palette,
  'Business & Marketing': Briefcase,
  'Communication Skills': MessageSquare,
  Other: Compass,
};

export function TopicSelector({
  onSelectTopic,
  onCancel,
  hasExistingTopics,
}: TopicSelectorProps) {
  const [selectedCategory, setSelectedCategory] = useState<TopicCategory>('Web Development');
  const [topicInput, setTopicInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const activeCategoryObj =
    TOPIC_CATEGORIES.find((c) => c.id === selectedCategory) ?? TOPIC_CATEGORIES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = topicInput.trim();
    if (trimmed.length < 2) {
      setValidationError('Please pick a suggested topic or enter at least 2 characters.');
      return;
    }
    if (trimmed.length > 120) {
      setValidationError('Topic name must be 120 characters or fewer.');
      return;
    }
    setValidationError(null);
    onSelectTopic(trimmed, selectedCategory);
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      {hasExistingTopics && onCancel && (
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </button>
      )}

      <div className="mb-8">
        <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-2">
          Step 01 · Topic Selection
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
          What do you want to learn today?
        </h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          Choose a category below or enter any custom subject. LearnFly will generate a short
          diagnostic assessment tailored specifically to your topic.
        </p>
      </div>

      {/* Category Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
        {TOPIC_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat.id];
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setValidationError(null);
              }}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-600 dark:border-indigo-500'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <Icon
                className={`w-5 h-5 mb-2.5 ${
                  isSelected
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {cat.label}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {cat.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Topic Picker + Custom Input */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8"
      >
        <div className="mb-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
            Popular tracks in {activeCategoryObj.label}
          </p>
          <div className="flex flex-wrap gap-2">
            {activeCategoryObj.suggestedTopics.map((suggestion) => {
              const active = topicInput.trim().toLowerCase() === suggestion.toLowerCase();
              return (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setTopicInput(suggestion);
                    setValidationError(null);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
                  }`}
                >
                  {suggestion}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-5 border-t border-slate-100 dark:border-slate-800">
          <label
            htmlFor="custom-topic-input"
            className="block text-sm font-semibold text-slate-900 dark:text-white mb-2"
          >
            Or enter a specific / custom topic
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              id="custom-topic-input"
              type="text"
              value={topicInput}
              onChange={(e) => {
                setTopicInput(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder={`e.g. ${activeCategoryObj.suggestedTopics[0]} or Kubernetes Security`}
              className="flex-1 px-4 py-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Start Skill Assessment</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          {validationError && (
            <p className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
              {validationError}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
