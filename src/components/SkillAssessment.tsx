import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  Loader2,
  RotateCcw,
  Target,
} from 'lucide-react';
import { selectCuratedResources } from '../data/curatedResources.ts';
import type {
  AssessmentAnswer,
  AssessmentEvaluationResult,
  AssessmentQuestion,
  LearningPreference,
  LearningResource,
  SkillLevel,
  TopicCategory,
} from '../types/learnfly.ts';
import { SkillGauge } from './SkillGauge.tsx';

interface SkillAssessmentProps {
  topicName: string;
  category: TopicCategory | string;
  learningPreference: LearningPreference;
  previousLevel?: SkillLevel | null;
  onCancel: () => void;
  onComplete: (result: {
    evaluation: AssessmentEvaluationResult;
    mergedResources: LearningResource[];
  }) => Promise<void>;
}

export function SkillAssessment({
  topicName,
  category,
  learningPreference,
  previousLevel = null,
  onCancel,
  onComplete,
}: SkillAssessmentProps) {
  const [stage, setStage] = useState<'loading-quiz' | 'quiz' | 'evaluating' | 'results' | 'error'>(
    'loading-quiz'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [questions, setQuestions] = useState<AssessmentQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selections, setSelections] = useState<Record<number, number>>({});
  const [evaluation, setEvaluation] = useState<AssessmentEvaluationResult | null>(null);
  const [mergedResources, setMergedResources] = useState<LearningResource[]>([]);
  const [saving, setSaving] = useState(false);

  const loadQuestions = async (externalSignal?: AbortSignal) => {
    setStage('loading-quiz');
    setErrorMsg(null);
    setCurrentIndex(0);
    setSelections({});

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 35000);
    const onExternalAbort = () => controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort);

    try {
      const res = await fetch('/api/ai/assessment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          topic: topicName,
          category,
          previousLevel,
        }),
      });

      const raw = await res.text();
      let data: { questions?: AssessmentQuestion[]; error?: string } = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(`Server returned an invalid response (${res.status}).`);
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate assessment questions.');
      }
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error('No assessment questions were returned.');
      }
      if (externalSignal?.aborted) return;

      setQuestions(data.questions);
      setStage('quiz');
    } catch (err) {
      if (externalSignal?.aborted) return;
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? 'The assessment request timed out. Please try again.'
          : err instanceof Error
          ? err.message
          : 'Unable to start assessment.';
      setErrorMsg(msg);
      setStage('error');
    } finally {
      window.clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void loadQuestions(controller.signal);
    return () => controller.abort();
  }, [topicName, category, previousLevel]);

  const currentQuestion = questions[currentIndex];
  const currentSelection = selections[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;

  const handleSelectOption = (optionIndex: number) => {
    setSelections((prev) => ({ ...prev, [currentIndex]: optionIndex }));
  };

  const handleSubmitAssessment = async () => {
    setStage('evaluating');
    setErrorMsg(null);

    const answers: AssessmentAnswer[] = questions.map((q, idx) => {
      const selected = selections[idx] ?? -1;
      return {
        questionId: q.id,
        selectedIndex: selected,
        isCorrect: selected === q.correctIndex,
        difficulty: q.difficulty,
        subtopic: q.subtopic,
      };
    });

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 35000);

    try {
      const res = await fetch('/api/ai/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          topic: topicName,
          category,
          learningPreference,
          questions,
          answers,
        }),
      });
      const raw = await res.text();
      let data: (AssessmentEvaluationResult & { error?: string }) | null = null;
      try {
        data = raw ? JSON.parse(raw) : null;
      } catch {
        throw new Error(`Server returned an invalid response (${res.status}).`);
      }

      if (!res.ok || !data) {
        throw new Error(data?.error || 'Failed to evaluate assessment.');
      }

      const curated = selectCuratedResources(
        topicName,
        category,
        data.skillLevel,
        data.weakAreas,
        5
      );
      const combined = [...curated, ...(data.aiTailoredResources || [])];

      setEvaluation(data);
      setMergedResources(combined);
      setStage('results');
    } catch (err) {
      const msg =
        err instanceof Error && err.name === 'AbortError'
          ? 'Evaluating your assessment timed out. Please retry.'
          : err instanceof Error
          ? err.message
          : 'Unable to evaluate assessment.';
      setErrorMsg(msg);
      setStage('error');
    } finally {
      window.clearTimeout(timer);
    }
  };

  const handleContinueToDashboard = async () => {
    if (!evaluation) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await onComplete({ evaluation, mergedResources });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save assessment results.');
      setSaving(false);
    }
  };

  if (stage === 'loading-quiz' || stage === 'evaluating') {
    return (
      <div className="max-w-2xl mx-auto px-6 py-20 text-center">
        <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-5">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {stage === 'loading-quiz'
            ? `Designing your ${topicName} assessment`
            : 'Analyzing skill level and knowledge gaps'}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          {stage === 'loading-quiz'
            ? 'Generating progressive questions from foundational concepts to deeper problem solving...'
            : 'Weighting your answers by question difficulty and building a personalized learning roadmap...'}
        </p>
      </div>
    );
  }

  if (stage === 'error') {
    return (
      <div className="max-w-xl mx-auto px-6 py-16">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
          <div className="w-11 h-11 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Assessment could not be completed
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{errorMsg}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              onClick={onCancel}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Change Topic
            </button>
            <button
              onClick={() => void loadQuestions()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'results' && evaluation) {
    return (
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1.5">
              Assessment Complete · {topicName}
            </p>
            <h1 className="font-display text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Your Personalized Skill Diagnosis
            </h1>
          </div>
          <button
            onClick={handleContinueToDashboard}
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Plan...</span>
              </>
            ) : (
              <>
                <span>Open Personalized Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Overview Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <SkillGauge level={evaluation.skillLevel} scorePercent={evaluation.weightedScore} />
            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Raw Score</p>
                <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {evaluation.correctCount}/{evaluation.totalQuestions}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
                <p className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                  {evaluation.scorePercent}%
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Weighted</p>
                <p className="font-mono font-semibold tabular-nums text-indigo-600 dark:text-indigo-400 mt-0.5">
                  {evaluation.weightedScore}%
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Diagnostic Summary
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {evaluation.summary}
              </p>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-start gap-3">
              <Compass className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Recommended Starting Point
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-white mt-0.5">
                  {evaluation.recommendedStart}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Strengths & Gaps */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-display text-base font-semibold mb-4">
              <CheckCircle2 className="w-5 h-5" />
              <h3>Strong Areas</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {(evaluation.strongAreas.length > 0
                ? evaluation.strongAreas
                : ['Completed baseline diagnostic']
              ).map((area) => (
                <li
                  key={area}
                  className="py-2 px-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
                >
                  {area}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
            <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-display text-base font-semibold mb-4">
              <Target className="w-5 h-5" />
              <h3>Knowledge Gaps to Target</h3>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              {(evaluation.weakAreas.length > 0
                ? evaluation.weakAreas
                : ['Ready for next-tier challenges']
              ).map((gap) => (
                <li
                  key={gap}
                  className="py-2 px-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70"
                >
                  {gap}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Roadmap Preview */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Generated {evaluation.skillLevel} Roadmap ({evaluation.roadmapModules.length} Modules)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Filtered specifically to match your detected proficiency—no mismatched overload.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {evaluation.roadmapModules.map((mod) => (
              <div
                key={mod.id}
                className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  Module {String(mod.stepNumber).padStart(2, '0')} · {mod.estimatedMinutes} min
                </p>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mt-1">
                  {mod.title}
                </h3>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  {mod.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Active Quiz View (One question at a time)
  if (!currentQuestion) return null;

  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  return (
    <div className="max-w-3xl mx-auto px-6 py-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Assessment</span>
        </button>

        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
          {topicName} · Question {currentIndex + 1} of {questions.length}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden mb-8">
        <div
          className="h-full bg-indigo-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
          <span>{currentQuestion.difficulty} tier</span>
          <span aria-hidden="true">·</span>
          <span>{currentQuestion.subtopic}</span>
        </div>

        <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white leading-snug">
          {currentQuestion.question}
        </h2>

        <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
          {currentQuestion.options.map((option, idx) => {
            const isSelected = currentSelection === idx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors flex items-start gap-3 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-600 dark:border-indigo-500 text-slate-900 dark:text-white font-medium'
                    : 'bg-[#F8FAFC] dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span
                  className={`font-mono text-xs w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-slate-500'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="pt-0.5">{option}</span>
              </button>
            );
          })}

          {/* Dedicated "I don't know" option */}
          <button
            type="button"
            role="radio"
            aria-checked={currentSelection === -1}
            onClick={() => handleSelectOption(-1)}
            className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors flex items-center gap-3 cursor-pointer ${
              currentSelection === -1
                ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-600 dark:border-sky-500 text-slate-900 dark:text-white font-medium'
                : 'bg-white dark:bg-slate-900 border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-400'
            }`}
          >
            <HelpCircle className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
            <span>I don&apos;t know yet (skip without guessing)</span>
          </button>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>

          {isLastQuestion ? (
            <button
              type="button"
              disabled={currentSelection === undefined}
              onClick={() => void handleSubmitAssessment()}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <span>Finish & Analyze Skill Level</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={currentSelection === undefined}
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              <span>Next Question</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
