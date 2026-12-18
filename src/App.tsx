import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { AuthModal } from './components/AuthModal.tsx';
import { DashboardShell, type NavTabId } from './components/DashboardShell.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { SkillAssessment } from './components/SkillAssessment.tsx';
import { TopicSelector } from './components/TopicSelector.tsx';
import { AIAssistantView } from './components/views/AIAssistantView.tsx';
import { AnalyticsView } from './components/views/AnalyticsView.tsx';
import { AssessmentsView } from './components/views/AssessmentsView.tsx';
import { DashboardOverview } from './components/views/DashboardOverview.tsx';
import { PracticeDrillModal } from './components/views/PracticeDrillModal.tsx';
import { ProfileAndSettingsView } from './components/views/ProfileAndSettingsView.tsx';
import { ResourcesView } from './components/views/ResourcesView.tsx';
import { RoadmapView } from './components/views/RoadmapView.tsx';
import { auth } from './lib/firebase.ts';
import {
  deleteTopicPlan,
  ensureUserProfile,
  fetchAssessmentHistory,
  fetchUserTopics,
  sanitizeId,
  saveTopicAndAssessment,
  updateTopicProgress,
} from './services/firestoreService.ts';
import type {
  AssessmentAttempt,
  AssessmentEvaluationResult,
  LearningResource,
  TopicCategory,
  TopicLearningPlan,
  UserProfile,
} from './types/learnfly.ts';

function LearnFlyApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [topics, setTopics] = useState<TopicLearningPlan[]>([]);
  const [attempts, setAttempts] = useState<AssessmentAttempt[]>([]);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);

  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null);
  const [showWorkspace, setShowWorkspace] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');

  // Active assessment flow state
  const [pendingAssessment, setPendingAssessment] = useState<{
    topicId: string;
    topicName: string;
    category: TopicCategory | string;
    existingTopic: TopicLearningPlan | null;
  } | null>(null);

  // Practice drill modal
  const [practiceModuleTitle, setPracticeModuleTitle] = useState<string | null>(null);

  // Theme toggle
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return typeof window !== 'undefined' && localStorage.getItem('learnfly_theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('learnfly_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const loadUserWorkspace = async (firebaseUser: User) => {
    setLoadingWorkspace(true);
    try {
      const [userProf, userTopics, userAttempts] = await Promise.all([
        ensureUserProfile(firebaseUser),
        fetchUserTopics(firebaseUser.uid),
        fetchAssessmentHistory(firebaseUser.uid),
      ]);
      setProfile(userProf);
      setTopics(userTopics);
      setAttempts(userAttempts);
      if (userTopics.length > 0) {
        setActiveTopicId((prev) =>
          prev && userTopics.some((t) => t.id === prev) ? prev : userTopics[0].id
        );
        setActiveTab('dashboard');
      } else {
        setActiveTopicId(null);
        setActiveTab('explore');
      }
    } finally {
      setLoadingWorkspace(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        setShowWorkspace(true);
        void loadUserWorkspace(firebaseUser);
      } else {
        setProfile(null);
        setTopics([]);
        setAttempts([]);
        setActiveTopicId(null);
        setPendingAssessment(null);
        setShowWorkspace(false);
      }
    });
    return unsubscribe;
  }, []);

  const activeTopic = topics.find((t) => t.id === activeTopicId) ?? topics[0] ?? null;

  const handleGetStarted = () => {
    if (user) {
      setShowWorkspace(true);
      if (topics.length === 0) {
        setActiveTab('explore');
      }
    } else {
      setAuthModalMode('signup');
    }
  };

  const handleStartAssessment = (topicName: string, category: TopicCategory) => {
    const topicId = sanitizeId(topicName);
    const existing = topics.find((t) => t.id === topicId) ?? null;
    setPendingAssessment({
      topicId,
      topicName,
      category,
      existingTopic: existing,
    });
  };

  const handleRetakeTopic = (topic: TopicLearningPlan) => {
    setPendingAssessment({
      topicId: topic.id,
      topicName: topic.topicName,
      category: topic.category,
      existingTopic: topic,
    });
  };

  const handleAssessmentComplete = async ({
    evaluation,
    mergedResources,
  }: {
    evaluation: AssessmentEvaluationResult;
    mergedResources: LearningResource[];
  }) => {
    if (!user || !pendingAssessment) return;

    const savedPlan = await saveTopicAndAssessment({
      uid: user.uid,
      topicId: pendingAssessment.topicId,
      topicName: pendingAssessment.topicName,
      category: pendingAssessment.category,
      skillLevel: evaluation.skillLevel,
      scorePercent: evaluation.scorePercent,
      weightedScore: evaluation.weightedScore,
      correctCount: evaluation.correctCount,
      totalQuestions: evaluation.totalQuestions,
      summary: evaluation.summary,
      recommendedStart: evaluation.recommendedStart,
      strongAreas: evaluation.strongAreas,
      weakAreas: evaluation.weakAreas,
      roadmapModules: evaluation.roadmapModules,
      recommendedResources: mergedResources,
      existingTopic: pendingAssessment.existingTopic,
    });

    const refreshedAttempts = await fetchAssessmentHistory(user.uid);
    setAttempts(refreshedAttempts);
    setTopics((prev) => {
      const filtered = prev.filter((t) => t.id !== savedPlan.id);
      return [savedPlan, ...filtered];
    });
    setActiveTopicId(savedPlan.id);
    setPendingAssessment(null);
    setActiveTab('dashboard');
  };

  const persistProgress = async (
    nextTopic: TopicLearningPlan,
    addedMinutes: number
  ) => {
    if (!user || !profile) return;
    const nextTotalMinutes = profile.totalLearningMinutes + addedMinutes;

    setTopics((prev) => prev.map((t) => (t.id === nextTopic.id ? nextTopic : t)));
    setProfile({ ...profile, totalLearningMinutes: nextTotalMinutes });

    await updateTopicProgress({
      uid: user.uid,
      topicId: nextTopic.id,
      roadmapModules: nextTopic.roadmapModules,
      completedResourceIds: nextTopic.completedResourceIds,
      progressPercent: nextTopic.progressPercent,
      timeSpentMinutes: nextTopic.timeSpentMinutes,
      newTotalLearningMinutes: nextTotalMinutes,
    });
  };

  const handleToggleModule = (moduleId: string) => {
    if (!activeTopic) return;
    let addedMin = 0;
    const nextModules = activeTopic.roadmapModules.map((m) => {
      if (m.id !== moduleId) return m;
      const nextDone = !m.completed;
      if (nextDone) addedMin = m.estimatedMinutes;
      return { ...m, completed: nextDone };
    });

    const doneCount = nextModules.filter((m) => m.completed).length;
    const progressPercent =
      nextModules.length > 0 ? Math.round((doneCount / nextModules.length) * 100) : 0;

    const nextTopic: TopicLearningPlan = {
      ...activeTopic,
      roadmapModules: nextModules,
      progressPercent,
      timeSpentMinutes: activeTopic.timeSpentMinutes + addedMin,
    };

    void persistProgress(nextTopic, addedMin);
  };

  const handleToggleResource = (resourceId: string) => {
    if (!activeTopic) return;
    const exists = activeTopic.completedResourceIds.includes(resourceId);
    const resObj = activeTopic.recommendedResources.find((r) => r.id === resourceId);
    const addedMin = !exists && resObj ? Math.min(45, resObj.estimatedMinutes) : 0;

    const nextCompletedIds = exists
      ? activeTopic.completedResourceIds.filter((id) => id !== resourceId)
      : [...activeTopic.completedResourceIds, resourceId];

    const nextTopic: TopicLearningPlan = {
      ...activeTopic,
      completedResourceIds: nextCompletedIds,
      timeSpentMinutes: activeTopic.timeSpentMinutes + addedMin,
    };

    void persistProgress(nextTopic, addedMin);
  };

  const handleCompleteDrill = (minutesLogged: number) => {
    if (!activeTopic) return;
    const nextTopic: TopicLearningPlan = {
      ...activeTopic,
      timeSpentMinutes: activeTopic.timeSpentMinutes + minutesLogged,
    };
    void persistProgress(nextTopic, minutesLogged);
  };

  const handleDeleteTopic = async (topicId: string) => {
    if (!user) return;
    await deleteTopicPlan(user.uid, topicId);
    const remaining = topics.filter((t) => t.id !== topicId);
    setTopics(remaining);
    if (activeTopicId === topicId) {
      setActiveTopicId(remaining[0]?.id ?? null);
    }
    if (remaining.length === 0) {
      setActiveTab('explore');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady || (user && loadingWorkspace && !profile)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 flex flex-col items-center justify-center p-6">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          Loading LearnFly workspace...
        </p>
      </div>
    );
  }

  if (!user || !showWorkspace || !profile) {
    return (
      <>
        <LandingPage
          isAuthenticated={Boolean(user)}
          onGetStarted={handleGetStarted}
          onOpenAuth={(mode) => setAuthModalMode(mode)}
        />
        {authModalMode && (
          <AuthModal
            mode={authModalMode}
            onClose={() => setAuthModalMode(null)}
            onSwitchMode={(m) => setAuthModalMode(m)}
            onSuccess={() => {
              setAuthModalMode(null);
              setShowWorkspace(true);
            }}
          />
        )}
      </>
    );
  }

  // Active Assessment Flow (full-focus layout)
  if (pendingAssessment) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] dark:bg-slate-950 text-slate-900 dark:text-slate-100">
        <SkillAssessment
          topicName={pendingAssessment.topicName}
          category={pendingAssessment.category}
          learningPreference={profile.learningPreference}
          previousLevel={pendingAssessment.existingTopic?.skillLevel ?? null}
          onCancel={() => setPendingAssessment(null)}
          onComplete={handleAssessmentComplete}
        />
      </div>
    );
  }

  return (
    <DashboardShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      profile={profile}
      topics={topics}
      activeTopic={activeTopic}
      onSelectTopic={(id) => {
        setActiveTopicId(id);
        if (activeTab === 'explore') setActiveTab('dashboard');
      }}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
    >
      {activeTab === 'explore' || !activeTopic ? (
        <TopicSelector
          hasExistingTopics={topics.length > 0}
          onCancel={() => setActiveTab('dashboard')}
          onSelectTopic={handleStartAssessment}
        />
      ) : activeTab === 'dashboard' ? (
        <DashboardOverview
          profile={profile}
          activeTopic={activeTopic}
          allTopics={topics}
          searchQuery={searchQuery}
          onSelectTopic={(id) => setActiveTopicId(id)}
          onNavigate={(tab) => setActiveTab(tab as NavTabId)}
          onToggleModule={handleToggleModule}
          onToggleResource={handleToggleResource}
          onLaunchPractice={(title) => setPracticeModuleTitle(title)}
          onRetakeAssessment={() => handleRetakeTopic(activeTopic)}
          onStartNewTopic={() => setActiveTab('explore')}
        />
      ) : activeTab === 'learning' ? (
        <ResourcesView
          activeTopic={activeTopic}
          searchQuery={searchQuery}
          onToggleResource={handleToggleResource}
          onLaunchPractice={(title) => setPracticeModuleTitle(title)}
        />
      ) : activeTab === 'roadmap' ? (
        <RoadmapView
          activeTopic={activeTopic}
          onToggleModule={handleToggleModule}
          onLaunchPractice={(title) => setPracticeModuleTitle(title)}
        />
      ) : activeTab === 'assistant' ? (
        <AIAssistantView uid={user.uid} activeTopic={activeTopic} />
      ) : activeTab === 'assessments' ? (
        <AssessmentsView
          topics={topics}
          attempts={attempts}
          onRetakeTopic={handleRetakeTopic}
          onDeleteTopic={(id) => void handleDeleteTopic(id)}
          onOpenTopic={(id) => {
            setActiveTopicId(id);
            setActiveTab('dashboard');
          }}
          onStartNewTopic={() => setActiveTab('explore')}
        />
      ) : activeTab === 'analytics' ? (
        <AnalyticsView profile={profile} topics={topics} attempts={attempts} />
      ) : (
        <ProfileAndSettingsView
          section={activeTab === 'profile' ? 'profile' : 'settings'}
          profile={profile}
          topics={topics}
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((d) => !d)}
          onProfileUpdated={(next) => setProfile(next)}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {practiceModuleTitle && activeTopic && (
        <PracticeDrillModal
          topicName={activeTopic.topicName}
          moduleTitle={practiceModuleTitle}
          skillLevel={activeTopic.skillLevel}
          onClose={() => setPracticeModuleTitle(null)}
          onCompleteDrill={handleCompleteDrill}
        />
      )}
    </DashboardShell>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LearnFlyApp />
    </ErrorBoundary>
  );
}
