import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import type { PracticeDrillQuestion, SkillLevel } from '../../types/learnfly.ts';

interface PracticeDrillModalProps {
  topicName: string;
  moduleTitle: string;
  skillLevel: SkillLevel;
  onClose: () => void;
  onCompleteDrill: (minutesLogged: number) => void;
}

export function PracticeDrillModal({
  topicName,
  moduleTitle,
  skillLevel,
  onClose,
  onCompleteDrill,
}: PracticeDrillModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [questions, setQuestions] = useState<PracticeDrillQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const loadDrill = async () => {
    setLoading(true);
    setError(null);
    setIdx(0);
    setSelected(null);
    setShowHint(false);
    setChecked(false);
    setCorrectCount(0);
    setFinished(false);

    try {
      const res = await fetch('/api/ai/practice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topicName, moduleTitle, skillLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate practice drill.');
      }
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load practice drill.');
    } finally {
      setLoading(false);
    }
  };

  useState(() => {
    void loadDrill();
  });

  const current = questions[idx];

  const handleCheck = () => {
    if (selected === null || !current) return;
    setChecked(true);
    if (selected === current.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (idx + 1 < questions.length) {
      setIdx((i) => i + 1);
      setSelected(null);
      setShowHint(false);
      setChecked(false);
    } else {
      setFinished(true);
      onCompleteDrill(10);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="practice-modal-title"
    >
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
              {topicName} · {skillLevel} Practice Drill
            </p>
            <h2
              id="practice-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5"
            >
              {moduleTitle}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close practice drill"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading && (
          <div className="py-14 text-center">
            <Loader2 className="w-7 h-7 text-indigo-600 animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Generating {skillLevel.toLowerCase()} practice questions...
            </p>
          </div>
        )}

        {!loading && error && (
          <div className="py-8 text-center">
            <AlertCircle className="w-7 h-7 text-red-600 mx-auto mb-3" />
            <p className="text-sm text-slate-700 dark:text-slate-300 mb-4">{error}</p>
            <button
              onClick={() => void loadDrill()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {!loading && !error && finished && (
          <div className="py-8 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Practice Complete
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              You answered {correctCount} of {questions.length} correctly. +10 study minutes logged.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                onClick={() => void loadDrill()}
                className="px-4 py-2 border border-slate-200 dark:border-slate-700 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                New Set
              </button>
              <button
                onClick={onClose}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {!loading && !error && !finished && current && (
          <div className="mt-5">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums mb-2">
              Question {idx + 1} of {questions.length}
            </p>
            <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {current.question}
            </p>

            <div className="mt-4 space-y-2.5">
              {current.options.map((opt, optIdx) => {
                const isSelected = selected === optIdx;
                const isCorrect = optIdx === current.correctIndex;
                let borderClass =
                  'bg-[#F8FAFC] dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200';
                if (checked) {
                  if (isCorrect) {
                    borderClass =
                      'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-600 text-emerald-900 dark:text-emerald-200 font-medium';
                  } else if (isSelected) {
                    borderClass =
                      'bg-red-50 dark:bg-red-950/40 border-red-500 text-red-900 dark:text-red-200';
                  }
                } else if (isSelected) {
                  borderClass =
                    'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-600 text-slate-900 dark:text-white font-medium';
                }

                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={checked}
                    onClick={() => setSelected(optIdx)}
                    className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${borderClass}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {showHint && !checked && (
              <div className="mt-4 p-3 rounded-lg bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-200">
                <span className="font-semibold">Hint: </span>
                {current.hint}
              </div>
            )}

            {checked && (
              <div className="mt-4 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold">Explanation: </span>
                {current.explanation}
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              {!checked ? (
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>{showHint ? 'Hide Hint' : 'Need a Hint?'}</span>
                </button>
              ) : (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {selected === current.correctIndex ? 'Correct answer' : 'Review explanation above'}
                </span>
              )}

              {!checked ? (
                <button
                  type="button"
                  disabled={selected === null}
                  onClick={handleCheck}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleNext}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                >
                  {idx + 1 < questions.length ? 'Next Question' : 'Finish Drill'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
