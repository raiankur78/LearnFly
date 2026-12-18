import { useState } from 'react';
import { CheckCircle2, LogOut, Moon, Sun } from 'lucide-react';
import { updateUserSettings } from '../../services/firestoreService.ts';
import type {
  LearningPreference,
  TopicLearningPlan,
  UserProfile,
} from '../../types/learnfly.ts';

interface ProfileAndSettingsViewProps {
  section: 'profile' | 'settings';
  profile: UserProfile;
  topics: TopicLearningPlan[];
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onProfileUpdated: (next: UserProfile) => void;
  onSignOut: () => void;
}

export function ProfileAndSettingsView({
  section,
  profile,
  topics,
  darkMode,
  onToggleDarkMode,
  onProfileUpdated,
  onSignOut,
}: ProfileAndSettingsViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [learningPreference, setLearningPreference] = useState<LearningPreference>(
    profile.learningPreference
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(profile.dailyGoalMinutes);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setError('Display name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await updateUserSettings(profile.uid, {
        displayName: displayName.trim(),
        learningPreference,
        dailyGoalMinutes,
      });
      onProfileUpdated({
        ...profile,
        displayName: displayName.trim(),
        learningPreference,
        dailyGoalMinutes,
      });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
          Account & Preferences
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mt-0.5">
          {section === 'profile' ? 'Learner Profile' : 'Platform Settings'}
        </h1>
      </div>

      {/* Profile Summary Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {profile.photoURL ? (
            <img
              src={profile.photoURL}
              alt={profile.displayName}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-indigo-600 text-white font-display font-bold text-xl flex items-center justify-center">
              {profile.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {profile.displayName}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">{profile.email}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {topics.length} active learning {topics.length === 1 ? 'track' : 'tracks'} ·{' '}
              {profile.streakDays}-day streak · {profile.totalLearningMinutes} total min
            </p>
          </div>
        </div>

        <button
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 hover:border-red-300 text-slate-700 dark:text-slate-300 hover:text-red-600 text-sm font-medium rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>

      {/* Preferences & Settings Form */}
      <form
        onSubmit={handleSave}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6"
      >
        <div>
          <label
            htmlFor="profile-display-name"
            className="block text-sm font-semibold text-slate-900 dark:text-white mb-2"
          >
            Display Name
          </label>
          <input
            id="profile-display-name"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={100}
            className="w-full px-4 py-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-900 dark:text-white mb-2">
            Preferred Learning Style
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                { id: 'balanced', label: 'Balanced' },
                { id: 'hands-on', label: 'Hands-On Projects' },
                { id: 'visual', label: 'Visual & Video' },
                { id: 'reading', label: 'Docs & Articles' },
              ] as { id: LearningPreference; label: string }[]
            ).map((pref) => (
              <button
                key={pref.id}
                type="button"
                onClick={() => setLearningPreference(pref.id)}
                className={`px-3 py-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  learningPreference === pref.id
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {pref.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="daily-goal-range"
              className="text-sm font-semibold text-slate-900 dark:text-white"
            >
              Daily Study Goal
            </label>
            <span className="font-mono text-sm font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
              {dailyGoalMinutes} min/day
            </span>
          </div>
          <input
            id="daily-goal-range"
            type="range"
            min={10}
            max={120}
            step={5}
            value={dailyGoalMinutes}
            onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
            className="w-full accent-indigo-600"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Appearance Theme
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between light editorial mode and dark slate mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
            <span>{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>
        </div>

        {error && (
          <p className="text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
        )}

        {savedNotice && (
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-4 h-4" />
            <span>Preferences saved to your profile.</span>
          </p>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
}
