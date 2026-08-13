export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  preferredLanguage: string;
  theme: 'dark' | 'light';
  joinedDate: string;
  provider: 'email' | 'google' | 'apple';
  targetExamTitle?: string;
  targetExamDate?: string;
  targetExamTime?: string;
  plan?: 'free' | 'pro';
  trialStartedAt?: string;
  hasBillingInfo?: boolean;
  trialExpiredNotified?: boolean;
}

export type TopicCategory =
  | 'Mathematics'
  | 'Computer Science & Coding'
  | 'Sciences'
  | 'Humanities & History'
  | 'Languages'
  | 'Medicine & Bio'
  | 'Law & Business'
  | 'Custom';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  explanation?: string;
  difficulty: Difficulty;
  lastReviewed?: string;
  nextReviewDate?: string;
  masteryLevel: number; // 0 to 100
  mathFormula?: string;
  codeSnippet?: string;
  codeLanguage?: string;
}

export interface QuizOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  deckId: string;
  type: 'multiple_choice' | 'true_false' | 'code_completion' | 'math_derivation';
  prompt: string;
  options: QuizOption[];
  correctAnswerId: string;
  explanation: string;
  hint?: string;
  mathLatex?: string;
  codeBlock?: string;
  codeLanguage?: string;
}

export interface StudySummary {
  id: string;
  deckId: string;
  title: string;
  summaryMarkdown: string;
  keyConcepts: { title: string; detail: string }[];
  formulaSheet?: { formula: string; explanation: string }[];
  codeSnippets?: { code: string; language: string; explanation: string }[];
  schedule?: CoachScheduleItem[];
}

export interface StudyDeck {
  id: string;
  title: string;
  topic: string;
  category: TopicCategory;
  description: string;
  createdAt: string;
  lastStudiedAt: string;
  flashcardCount: number;
  quizCount: number;
  masteryProgress: number; // 0 - 100
  tags: string[];
  isOfflineSaved: boolean;
  syncedAt?: string;
  isCustomGenerated?: boolean;
  isPro?: boolean; // Exclusive Curated Premium Deck
}

export interface TutorStep {
  stepNumber: number;
  title: string;
  content: string;
  codeOrMath?: string;
}

export type LearningStyle = 'socratic' | 'eli5' | 'rigorous' | 'code';
export type UnderstandingLevel = 'beginner' | 'intermediate' | 'advanced';

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  steps?: TutorStep[];
  topicType?: 'math' | 'code' | 'general';
  learningStyle?: LearningStyle;
  verificationQuestion?: string;
  generatedDeck?: {
    id: string;
    title: string;
    topic: string;
    category: TopicCategory;
    description: string;
    flashcardCount: number;
    quizCount: number;
    previewCards?: { question: string; answer: string }[];
  };
}

export interface UserStats {
  totalCardsMastered: number;
  totalQuizzesTaken: number;
  totalStudyMinutes: number;
  categoryMastery: Record<string, number>;
  weakConcepts: { topic: string; concept: string; recallRate: number }[];
  lastActiveDate: string;
  dailyStudyMinutesGoal: number;
  todayStudyMinutes: number;
  // Gamification properties
  xp: number;
  level: number;
  completedChallengeIds: string[];
  unlockedBadgeIds: string[];
}

export interface UserPlan {
  tier: 'free' | 'premium';
  generatorsUsedThisMonth: number;
  maxFreeGenerationsPerMonth: number;
  aiTutorQueriesUsedToday: number;
  maxFreeTutorQueriesPerDay: number;
  essayAnalysesUsedThisMonth: number;
  maxFreeEssayAnalysesPerMonth: number;
  coachingSessionsUsedThisMonth: number;
  maxFreeCoachingSessionsPerMonth: number;
  isOfflineSyncEnabled: boolean;
}

export type DeviceView = 'desktop' | 'iphone' | 'android';

// Gamification Models
export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  iconName: 'Award' | 'Flame' | 'Code' | 'Sigma' | 'BookOpen' | 'Crown' | 'Sparkles' | 'Trophy';
  category: 'quiz' | 'mastery' | 'tutor' | 'essay' | 'pro';
  xpBonus: number;
  unlockedAt?: string;
  isUnlocked: boolean;
  progressPercent: number; // 0 to 100
}

export interface StudyChallenge {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  type: 'daily' | 'weekly';
  currentCount: number;
  targetCount: number;
  isCompleted: boolean;
  category: 'cards' | 'quiz' | 'tutor' | 'essay';
}

export interface LeaderboardUser {
  id: string;
  name: string;
  avatarUrl: string;
  level: number;
  xp: number;
  badgesCount: number;
  isUser?: boolean;
  isFriend?: boolean;
  rank: number;
}

// Essay Analyzer Model
export interface EssayLineSuggestion {
  originalText: string;
  suggestion: string;
  category: 'Style' | 'Clarity' | 'Transition' | 'Evidence';
}

export interface EssayFeedbackResult {
  overallScore: number; // 0 to 100
  letterGrade: string;
  thesisScore: number; // /25
  structureScore: number; // /25
  evidenceScore: number; // /25
  grammarScore: number; // /25
  strengths: string[];
  improvements: string[];
  lineByLineSuggestions: EssayLineSuggestion[];
  polishedExcerpt: string;
}

// AI Coaching Model
export interface TestContext {
  className: string;
  examTopic: string;
  testDate: string;
  daysUntilTest?: number; // 1 to 30 days
  understandingLevel: number; // 1 to 10
  targetGoal?: string;
  classNotes?: string;
  category: TopicCategory;
  customCategory?: string;
  attachedPhotos?: string[];
}

export interface CoachScheduleItem {
  id?: string;
  day: string;
  task: string;
  durationMins: number;
  category: TopicCategory;
  focusTopics?: string[];
  method?: string;
  userNotes?: string;
  isCompleted?: boolean;
  plannedResources?: string[];
}

export interface CoachSession {
  id: string;
  date: string;
  topic: string;
  velocityRating: 'Excellent' | 'On Track' | 'Needs Focus';
  coachingMessage: string;
  advice: string[];
  recommendedSchedule: CoachScheduleItem[];
  testContext?: TestContext;
  smartStudyGuide?: {
    highYieldTopics: string[];
    commonPitfalls: string[];
    recommendedTechnique: string;
  };
  generatedDeckId?: string;
}


