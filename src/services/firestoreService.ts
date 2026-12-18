import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AssessmentAttempt,
  AssistantMessage,
  LearningPreference,
  LearningResource,
  RoadmapModule,
  SkillLevel,
  TopicLearningPlan,
  UserProfile,
} from '../types/learnfly.ts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function sanitizeId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || `topic_${Date.now()}`;
}

function clip(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function clipList(items: string[], maxItems: number, maxLen = 180): string[] {
  return items
    .slice(0, maxItems)
    .map((s) => String(s).trim().slice(0, maxLen))
    .filter(Boolean);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const today = getTodayIsoDate();

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      const payload = {
        uid: user.uid,
        displayName: clip(user.displayName || 'Learner', 100),
        email: clip(user.email || 'user@learnfly.app', 160),
        ...(user.photoURL ? { photoURL: clip(user.photoURL, 500) } : {}),
        learningPreference: 'balanced' as LearningPreference,
        dailyGoalMinutes: 30,
        streakDays: 1,
        lastActiveDate: today,
        totalLearningMinutes: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, payload);
      return {
        uid: payload.uid,
        displayName: payload.displayName,
        email: payload.email,
        photoURL: payload.photoURL,
        learningPreference: payload.learningPreference,
        dailyGoalMinutes: payload.dailyGoalMinutes,
        streakDays: payload.streakDays,
        lastActiveDate: payload.lastActiveDate,
        totalLearningMinutes: payload.totalLearningMinutes,
      };
    }

    const data = snap.data() as UserProfile;
    if (data.lastActiveDate !== today) {
      const nextStreak =
        data.lastActiveDate === getYesterdayIsoDate() ? data.streakDays + 1 : 1;
      await updateDoc(userRef, {
        streakDays: Math.min(nextStreak, 3650),
        lastActiveDate: today,
        updatedAt: serverTimestamp(),
      });
      return { ...data, streakDays: nextStreak, lastActiveDate: today };
    }
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserSettings(
  uid: string,
  updates: {
    displayName: string;
    learningPreference: LearningPreference;
    dailyGoalMinutes: number;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clip(updates.displayName || 'Learner', 100),
      learningPreference: updates.learningPreference,
      dailyGoalMinutes: Math.max(10, Math.min(240, Math.round(updates.dailyGoalMinutes))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchUserTopics(uid: string): Promise<TopicLearningPlan[]> {
  const path = `users/${uid}/topics`;
  try {
    const q = query(
      collection(db, 'users', uid, 'topics'),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<TopicLearningPlan, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveTopicAndAssessment(params: {
  uid: string;
  topicId: string;
  topicName: string;
  category: string;
  skillLevel: SkillLevel;
  scorePercent: number;
  weightedScore: number;
  correctCount: number;
  totalQuestions: number;
  summary: string;
  recommendedStart: string;
  strongAreas: string[];
  weakAreas: string[];
  roadmapModules: RoadmapModule[];
  recommendedResources: LearningResource[];
  existingTopic?: TopicLearningPlan | null;
}): Promise<TopicLearningPlan> {
  const { uid, topicId, existingTopic } = params;
  const topicRef = doc(db, 'users', uid, 'topics', topicId);
  const assessmentId = `assess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const assessmentRef = doc(db, 'users', uid, 'assessments', assessmentId);

  const modules = params.roadmapModules.slice(0, 12);
  const resources = params.recommendedResources.slice(0, 15);
  const completedCount = modules.filter((m) => m.completed).length;
  const progressPercent =
    modules.length > 0 ? Math.round((completedCount / modules.length) * 100) : 0;

  const batch = writeBatch(db);

  if (existingTopic) {
    batch.update(topicRef, {
      skillLevel: params.skillLevel,
      latestScorePercent: Math.round(params.scorePercent),
      assessmentSummary: clip(params.summary, 1500),
      recommendedStart: clip(params.recommendedStart, 400),
      strongAreas: clipList(params.strongAreas, 10),
      weakAreas: clipList(params.weakAreas, 10),
      roadmapModules: modules,
      recommendedResources: resources,
      progressPercent,
      assessmentsCount: Math.min(100, (existingTopic.assessmentsCount || 1) + 1),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(topicRef, {
      ownerId: uid,
      topicName: clip(params.topicName, 120),
      category: clip(params.category, 80),
      skillLevel: params.skillLevel,
      initialSkillLevel: params.skillLevel,
      latestScorePercent: Math.round(params.scorePercent),
      assessmentSummary: clip(params.summary, 1500),
      recommendedStart: clip(params.recommendedStart, 400),
      strongAreas: clipList(params.strongAreas, 10),
      weakAreas: clipList(params.weakAreas, 10),
      roadmapModules: modules,
      recommendedResources: resources,
      completedResourceIds: [],
      progressPercent,
      timeSpentMinutes: 0,
      assessmentsCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  batch.set(assessmentRef, {
    ownerId: uid,
    topicId,
    topicName: clip(params.topicName, 120),
    skillLevel: params.skillLevel,
    scorePercent: Math.round(params.scorePercent),
    weightedScore: Math.round(params.weightedScore),
    correctCount: Math.max(0, Math.min(30, params.correctCount)),
    totalQuestions: Math.max(1, Math.min(30, params.totalQuestions)),
    strongAreas: clipList(params.strongAreas, 10),
    weakAreas: clipList(params.weakAreas, 10),
    summary: clip(params.summary, 1500),
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      id: topicId,
      ownerId: uid,
      topicName: clip(params.topicName, 120),
      category: clip(params.category, 80),
      skillLevel: params.skillLevel,
      initialSkillLevel: existingTopic?.initialSkillLevel ?? params.skillLevel,
      latestScorePercent: Math.round(params.scorePercent),
      assessmentSummary: clip(params.summary, 1500),
      recommendedStart: clip(params.recommendedStart, 400),
      strongAreas: clipList(params.strongAreas, 10),
      weakAreas: clipList(params.weakAreas, 10),
      roadmapModules: modules,
      recommendedResources: resources,
      completedResourceIds: existingTopic?.completedResourceIds ?? [],
      progressPercent,
      timeSpentMinutes: existingTopic?.timeSpentMinutes ?? 0,
      assessmentsCount: existingTopic ? existingTopic.assessmentsCount + 1 : 1,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/topics/${topicId}`);
  }
}

export async function updateTopicProgress(params: {
  uid: string;
  topicId: string;
  roadmapModules: RoadmapModule[];
  completedResourceIds: string[];
  progressPercent: number;
  timeSpentMinutes: number;
  newTotalLearningMinutes: number;
}): Promise<void> {
  const { uid, topicId } = params;
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid, 'topics', topicId), {
    roadmapModules: params.roadmapModules.slice(0, 12),
    completedResourceIds: clipList(params.completedResourceIds, 50, 120),
    progressPercent: Math.max(0, Math.min(100, Math.round(params.progressPercent))),
    timeSpentMinutes: Math.max(0, Math.min(100000, Math.round(params.timeSpentMinutes))),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    totalLearningMinutes: Math.max(0, Math.min(1000000, Math.round(params.newTotalLearningMinutes))),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/topics/${topicId}`);
  }
}

export async function deleteTopicPlan(uid: string, topicId: string): Promise<void> {
  const path = `users/${uid}/topics/${topicId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'topics', topicId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAssessmentHistory(uid: string): Promise<AssessmentAttempt[]> {
  const path = `users/${uid}/assessments`;
  try {
    const q = query(
      collection(db, 'users', uid, 'assessments'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAtMs =
        data.createdAt && typeof data.createdAt.toMillis === 'function'
          ? data.createdAt.toMillis()
          : Date.now();
      return {
        id: d.id,
        ownerId: data.ownerId,
        topicId: data.topicId,
        topicName: data.topicName,
        skillLevel: data.skillLevel,
        scorePercent: data.scorePercent,
        weightedScore: data.weightedScore,
        correctCount: data.correctCount,
        totalQuestions: data.totalQuestions,
        strongAreas: data.strongAreas || [],
        weakAreas: data.weakAreas || [],
        summary: data.summary || '',
        createdAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAssistantThread(
  uid: string,
  topicId: string
): Promise<AssistantMessage[]> {
  const path = `users/${uid}/assistantThreads/${topicId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'assistantThreads', topicId));
    if (!snap.exists()) return [];
    const data = snap.data();
    return Array.isArray(data.messages) ? (data.messages as AssistantMessage[]) : [];
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAssistantThread(
  uid: string,
  topicId: string,
  topicName: string,
  messages: AssistantMessage[]
): Promise<void> {
  const path = `users/${uid}/assistantThreads/${topicId}`;
  const threadRef = doc(db, 'users', uid, 'assistantThreads', topicId);
  const trimmed = messages.slice(-40).map((m) => ({
    id: clip(m.id, 64),
    role: m.role,
    content: clip(m.content, 4000),
    mode: m.mode || 'explain',
    timestamp: m.timestamp,
  }));

  try {
    const existing = await getDoc(threadRef);
    if (existing.exists()) {
      await updateDoc(threadRef, {
        messages: trimmed,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(threadRef, {
        ownerId: uid,
        topicId,
        topicName: clip(topicName, 120),
        messages: trimmed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
