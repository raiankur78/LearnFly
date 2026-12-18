export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type LearningPreference = 'visual' | 'hands-on' | 'reading' | 'balanced';

export type ResourceContentType =
  | 'YouTube Tutorial'
  | 'Documentation'
  | 'Article & Blog'
  | 'Interactive Platform'
  | 'Practice Exercise'
  | 'Mini Project'
  | 'PDF Guide';

export type TopicCategory =
  | 'Programming'
  | 'Web Development'
  | 'Artificial Intelligence'
  | 'Machine Learning'
  | 'Data Science'
  | 'Cybersecurity'
  | 'UI/UX Design'
  | 'Business & Marketing'
  | 'Communication Skills'
  | 'Other';

export interface AssessmentQuestion {
  id: string;
  difficulty: SkillLevel;
  subtopic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AssessmentAnswer {
  questionId: string;
  selectedIndex: number; // -1 means "I don't know"
  isCorrect: boolean;
  difficulty: SkillLevel;
  subtopic: string;
}

export interface RoadmapModule {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  level: SkillLevel;
  estimatedMinutes: number;
  completed: boolean;
  objectives: string[];
  keyConcepts: string[];
  practiceTask: string;
}

export interface LearningResource {
  id: string;
  title: string;
  description: string;
  skillLevel: SkillLevel;
  estimatedMinutes: number;
  contentType: ResourceContentType;
  objectives: string[];
  url: string;
  sourceName: string;
  origin: 'curated' | 'ai-tailored';
  categories?: TopicCategory[];
  keywords?: string[];
  interactivePrompt?: string;
}

export interface AssessmentEvaluationResult {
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
  aiTailoredResources: LearningResource[];
}

export interface TopicLearningPlan {
  id: string;
  ownerId: string;
  topicName: string;
  category: TopicCategory | string;
  skillLevel: SkillLevel;
  initialSkillLevel: SkillLevel;
  latestScorePercent: number;
  assessmentSummary: string;
  recommendedStart: string;
  strongAreas: string[];
  weakAreas: string[];
  roadmapModules: RoadmapModule[];
  recommendedResources: LearningResource[];
  completedResourceIds: string[];
  progressPercent: number;
  timeSpentMinutes: number;
  assessmentsCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssessmentAttempt {
  id: string;
  ownerId: string;
  topicId: string;
  topicName: string;
  skillLevel: SkillLevel;
  scorePercent: number;
  weightedScore: number;
  correctCount: number;
  totalQuestions: number;
  strongAreas: string[];
  weakAreas: string[];
  summary: string;
  createdAtMs?: number;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode?: 'explain' | 'practice' | 'hint' | 'next-step' | 'gap-check';
  timestamp: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  learningPreference: LearningPreference;
  dailyGoalMinutes: number;
  streakDays: number;
  lastActiveDate: string;
  totalLearningMinutes: number;
}

export interface PracticeDrillQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}
