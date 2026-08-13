import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  UserProfile,
  UserStats,
  UserPlan,
  CoachSession,
  TestContext,
  CoachScheduleItem,
  StudyDeck,
  Flashcard,
  QuizQuestion,
  StudySummary,
  TopicCategory,
} from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getSavedCoachSession, saveCoachSession } from '../utils/storage';
import {
  Compass,
  Sparkles,
  Calendar,
  Clock,
  TrendingUp,
  CheckCircle2,
  Lock,
  Loader2,
  BookOpen,
  Zap,
  Flame,
  Award,
  Sliders,
  ChevronRight,
  ChevronDown,
  Plus,
  Layers,
  FileText,
  BrainCircuit,
  GraduationCap,
  Check,
  Edit3,
  Target,
  ArrowRight,
  AlertCircle,
  HelpCircle,
  Crown,
  Send,
  MessageSquare,
  Image as ImageIcon,
  Upload,
  X,
} from 'lucide-react';

interface Props {
  userStats: UserStats;
  userPlan: UserPlan;
  userProfile?: UserProfile | null;
  onUpdateProfile?: (updated: UserProfile) => void;
  decks?: StudyDeck[];
  summariesMap?: Record<string, StudySummary>;
  onOpenUpgradeModal: () => void;
  onAwardXp?: (amount: number, reason: string) => void;
  onDeckCreated?: (
    newDeck: StudyDeck,
    cards: Flashcard[],
    quizzes: QuizQuestion[],
    summary?: StudySummary
  ) => void;
  onSelectDeck?: (deckId: string) => void;
  onUpdateUserPlan?: (updatedPlan: UserPlan) => void;
  onUpdateSummary?: (deckId: string, updatedSummary: StudySummary) => void;
  userId?: string;
}

export const AICoachSession: React.FC<Props> = ({
  userStats,
  userPlan,
  userProfile,
  onUpdateProfile,
  decks = [],
  summariesMap,
  onOpenUpgradeModal,
  onAwardXp,
  onDeckCreated,
  onSelectDeck,
  onUpdateUserPlan,
  onUpdateSummary,
  userId,
}) => {
  const { currentLanguage } = useLanguage();

  // Test & Class Context Form State
  const [testContext, setTestContext] = useState<TestContext>({
    className: 'Multivariable Calculus',
    examTopic: 'Gradient Vectors, Line Integrals & Green\'s Theorem',
    category: 'Mathematics',
    testDate: 'In 7 days',
    daysUntilTest: 7,
    understandingLevel: 5,
    targetGoal: 'Score 90%+ / A Grade',
    classNotes: '',
  });

  const [customCategory, setCustomCategory] = useState('');
  const [attachedPhotos, setAttachedPhotos] = useState<{ id: string; name: string; dataUrl: string }[]>([]);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file: File) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        if (dataUrl) {
          setAttachedPhotos((prev) => [
            ...prev,
            {
              id: `img-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
              name: file.name,
              dataUrl,
            },
          ]);
          setHasGeneratedCurrentPlan(false);
        }
      };
      reader.readAsDataURL(file);
    });

    if (e.target) e.target.value = '';
  };

  const removePhoto = (id: string) => {
    setAttachedPhotos((prev) => prev.filter((p) => p.id !== id));
    setHasGeneratedCurrentPlan(false);
  };

  const [hasGeneratedCurrentPlan, setHasGeneratedCurrentPlan] = useState(false);

  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const categoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (categoryRef.current && !categoryRef.current.contains(e.target as Node)) {
        setIsCategoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [isLoadingPlan, setIsLoadingPlan] = useState(false);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(false);
  const [statusText, setStatusText] = useState('');

  const getFirstIncompleteSessionDayIndex = (schedule?: CoachScheduleItem[]) => {
    if (!schedule || schedule.length === 0) return 0;
    const idx = schedule.findIndex((item) => !item.isCompleted);
    return idx !== -1 ? idx : 0;
  };

  // Persistent Session Data State
  const [sessionData, setSessionData] = useState<CoachSession | null>(() => getSavedCoachSession(userId));

  const updateSessionData = (newSession: CoachSession | null) => {
    setSessionData(newSession);
    saveCoachSession(newSession, userId);
  };

  useEffect(() => {
    const saved = getSavedCoachSession(userId);
    if (saved) {
      setSessionData(saved);
      setHasGeneratedCurrentPlan(true);
      if (saved.testContext) {
        setTestContext(saved.testContext);
        if (saved.testContext.category === 'Custom' && saved.testContext.customCategory) {
          setCustomCategory(saved.testContext.customCategory);
        }
      }
    }
  }, [userId]);

  // Interactive Schedule Edit & Requests State
  const [expandedDayIndex, setExpandedDayIndex] = useState<number | null>(() => {
    return getFirstIncompleteSessionDayIndex(sessionData?.recommendedSchedule);
  });

  useEffect(() => {
    if (sessionData?.recommendedSchedule && sessionData.recommendedSchedule.length > 0) {
      const nextIncomplete = getFirstIncompleteSessionDayIndex(sessionData.recommendedSchedule);
      setExpandedDayIndex(nextIncomplete);
    }
  }, [sessionData?.id, sessionData?.recommendedSchedule]);

  // Toggle Day Completion Handler
  const handleToggleDayCompletion = (idx: number) => {
    if (!sessionData) return;
    const updatedSchedule = [...sessionData.recommendedSchedule];
    const targetItem = updatedSchedule[idx];
    const nextCompleted = !targetItem.isCompleted;

    updatedSchedule[idx] = {
      ...targetItem,
      isCompleted: nextCompleted,
    };

    const updatedSession: CoachSession = {
      ...sessionData,
      recommendedSchedule: updatedSchedule,
    };

    updateSessionData(updatedSession);

    if (nextCompleted && expandedDayIndex === idx && updatedSession.recommendedSchedule) {
      const nextIncomplete = getFirstIncompleteSessionDayIndex(updatedSession.recommendedSchedule);
      setExpandedDayIndex(nextIncomplete);
    }

    // Sync with corresponding deck summary in summariesMap
    if (onUpdateSummary) {
      const targetDeckId = generatedResult?.deck?.id;
      if (targetDeckId && summariesMap?.[targetDeckId]) {
        onUpdateSummary(targetDeckId, {
          ...summariesMap[targetDeckId],
          schedule: updatedSchedule,
        });
      } else if (summariesMap) {
        const matchingEntry = Object.entries(summariesMap).find(([_, summ]) => {
          const s = summ as StudySummary;
          return s && Boolean(s.schedule) && s.schedule?.length === updatedSchedule.length;
        });
        if (matchingEntry) {
          const [dId, dSummary] = matchingEntry;
          onUpdateSummary(dId, {
            ...(dSummary as StudySummary),
            schedule: updatedSchedule,
          });
        }
      }
    }

    if (nextCompleted && onAwardXp) {
      onAwardXp(20, `Completed ${targetItem.day} study schedule task`);
    }
  };

  const [scheduleRequestText, setScheduleRequestText] = useState('');
  const [isAdjustingSchedule, setIsAdjustingSchedule] = useState(false);
  const [adjustScheduleSuccess, setAdjustScheduleSuccess] = useState(false);

  // Word Count Helper (Limit 200 words)
  const getWordCount = (text: string) => {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  };

  const handleScheduleRequestChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    const words = val.trim().split(/\s+/);
    if (val.trim() === '' || words.length <= 200) {
      setScheduleRequestText(val);
    } else if (getWordCount(val) <= getWordCount(scheduleRequestText)) {
      setScheduleRequestText(val);
    }
  };

  // Adjust Schedule with specific user requests
  const handleAdjustSchedule = async () => {
    if (!scheduleRequestText.trim() || !sessionData) return;
    setIsAdjustingSchedule(true);
    setAdjustScheduleSuccess(false);

    try {
      const res = await fetch('/api/generate/coach-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userStats,
          testContext: {
            ...testContext,
            additionalNotes: scheduleRequestText.trim(),
            specificRequests: scheduleRequestText.trim(),
          },
          language: currentLanguage,
        }),
      });

      if (res.ok) {
        const data: CoachSession = await res.json();
        const updatedSession = {
          ...data,
          testContext: {
            ...testContext,
            additionalNotes: scheduleRequestText.trim(),
          },
        };
        updateSessionData(updatedSession);
        setAdjustScheduleSuccess(true);
        setTimeout(() => setAdjustScheduleSuccess(false), 4000);
      }
    } catch (e) {
      console.error('Failed to adjust schedule:', e);
    } finally {
      setIsAdjustingSchedule(false);
    }
  };

  // Generated Materials Feedback
  const [generatedResult, setGeneratedResult] = useState<{
    deck: StudyDeck;
    cardsCount: number;
    quizCount: number;
    hasSummary: boolean;
  } | null>(null);

  const categoriesList: TopicCategory[] = [
    'Mathematics',
    'Computer Science & Coding',
    'Sciences',
    'Humanities & History',
    'Languages',
    'Medicine & Bio',
    'Law & Business',
    'Custom',
  ];

  const maxFreeSessions = userPlan.maxFreeCoachingSessionsPerMonth || 2;

  // Generate Tailored Study Plan
  const handleGeneratePlan = async () => {
    if (
      userPlan.tier === 'free' &&
      userPlan.coachingSessionsUsedThisMonth >= maxFreeSessions
    ) {
      onOpenUpgradeModal();
      return;
    }

    setIsLoadingPlan(true);
    setGeneratedResult(null);

    const effectiveCategory =
      testContext.category === 'Custom'
        ? customCategory.trim() || 'Custom'
        : testContext.category;

    const photoDataUrls = attachedPhotos.map((p) => p.dataUrl);

    const effectiveTestContext: TestContext = {
      ...testContext,
      category: effectiveCategory as TopicCategory,
      customCategory: testContext.category === 'Custom' ? customCategory : undefined,
      attachedPhotos: photoDataUrls,
    };

    try {
      const res = await fetch('/api/generate/coach-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userStats,
          testContext: effectiveTestContext,
          attachedPhotos: photoDataUrls,
          language: currentLanguage,
        }),
      });

      if (!res.ok) throw new Error('Failed to generate coach session');
      const data: CoachSession = await res.json();
      updateSessionData({
        ...data,
        testContext: effectiveTestContext,
      });
      setHasGeneratedCurrentPlan(true);

      if (userPlan.tier === 'free') {
        const updatedPlan: UserPlan = {
          ...userPlan,
          coachingSessionsUsedThisMonth: userPlan.coachingSessionsUsedThisMonth + 1,
        };
        if (onUpdateUserPlan) {
          onUpdateUserPlan(updatedPlan);
        }
      }

      if (onAwardXp) {
        onAwardXp(100, 'Created Tailored AI Study Plan');
      }
    } catch (e) {
      console.error(e);
      // Fallback
      const fallbackDays = Math.min(30, Math.max(1, testContext.daysUntilTest || 7));
      const fallbackSched: CoachScheduleItem[] = [];
      for (let i = 1; i <= fallbackDays; i++) {
        fallbackSched.push({
          day: `Day ${i}`,
          task: i === 1
            ? `Foundational Recall & Flashcard Drills for ${testContext.examTopic}`
            : i === fallbackDays
            ? `Final Timed Mock Quiz & Exam Readiness Check`
            : `Module ${i}: Problem Derivations & AI Verification`,
          durationMins: 25 + ((i * 5) % 20),
          category: testContext.category,
          method: i % 2 === 1 ? 'Flashcards & Active Recall' : 'Practice Problems & Quiz',
        });
      }

      updateSessionData({
        id: `coach-${Date.now()}`,
        date: new Date().toLocaleDateString(),
        topic: `${testContext.className}: ${testContext.examTopic}`,
        velocityRating: testContext.understandingLevel >= 8 ? 'Excellent' : testContext.understandingLevel >= 5 ? 'On Track' : 'Needs Focus',
        coachingMessage: `Diagnostic for ${testContext.className}: Focus on active recall and step-by-step problem derivations before test day on ${testContext.testDate}.`,
        advice: [
          'Master core formulas using active recall flashcards.',
          'Solve practice problems and verify steps with AI Tutor.',
        ],
        smartStudyGuide: {
          highYieldTopics: [
            `Core Formulas & Definitions`,
            `Standard Problem Models`,
          ],
          commonPitfalls: [
            'Rushing calculations without checking knowns',
            'Passive re-reading instead of active retrieval',
          ],
          recommendedTechnique: 'Spaced Active Retrieval',
        },
        recommendedSchedule: fallbackSched,
        testContext,
      });
      setHasGeneratedCurrentPlan(true);

      if (userPlan.tier === 'free') {
        const updatedPlan: UserPlan = {
          ...userPlan,
          coachingSessionsUsedThisMonth: userPlan.coachingSessionsUsedThisMonth + 1,
        };
        if (onUpdateUserPlan) {
          onUpdateUserPlan(updatedPlan);
        }
      }
    } finally {
      setIsLoadingPlan(false);
    }
  };

  // Generate All Tailored Study Materials (Flashcards, Quizzes, Summary)
  const handleGenerateMaterials = async () => {
    if (!sessionData) return;

    setIsLoadingMaterials(true);

    const className = testContext.className || 'your course';
    const topicName = testContext.examTopic || 'core subject';
    const statusMessages = [
      `Analyzing schedule & study specifications for ${className}...`,
      `Extracting key definitions & formulas for ${topicName}...`,
      `Drafting active-recall flashcard prompts for ${className}...`,
      `Generating interactive multiple-choice quiz questions...`,
      `Synthesizing executive summary & equation sheet for ${topicName}...`,
      `Finalizing custom study deck for ${className}...`,
    ];

    let msgIndex = 0;
    setStatusText(statusMessages[0]);
    const intervalId = setInterval(() => {
      msgIndex = (msgIndex + 1) % statusMessages.length;
      setStatusText(statusMessages[msgIndex]);
    }, 2000);

    try {
      const res = await fetch('/api/generate/coach-materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testContext: sessionData.testContext || testContext,
          schedule: sessionData.recommendedSchedule,
          additionalNotes: scheduleRequestText,
          language: currentLanguage,
        }),
      });

      if (!res.ok) throw new Error('Failed to generate study materials');
      const data = await res.json();

      const deckId = `deck-coach-${Date.now()}`;
      const cardsCount = data.flashcards?.length || 10;
      const quizCount = data.quizzes?.length || 5;

      const newDeck: StudyDeck = {
        id: deckId,
        title: data.deckTitle || `${testContext.className}: ${testContext.examTopic}`,
        topic: testContext.examTopic,
        category: (data.category as TopicCategory) || testContext.category,
        description: data.description || `Tailored AI study set generated for ${testContext.className} exam prep.`,
        createdAt: new Date().toISOString(),
        lastStudiedAt: new Date().toISOString(),
        flashcardCount: cardsCount,
        quizCount: quizCount,
        masteryProgress: 0,
        tags: [testContext.className, 'Exam Prep', 'AI Coach', '5-Day Plan'],
        isOfflineSaved: true,
        isCustomGenerated: true,
      };

      const cards: Flashcard[] = (data.flashcards || []).slice(0, 80).map((c: any, i: number) => ({
        id: `card-${deckId}-${i}`,
        deckId,
        question: c.question || `Question ${i + 1}`,
        answer: c.answer || `Answer ${i + 1}`,
        explanation: c.explanation || 'Detailed active recall explanation.',
        difficulty: (c.difficulty as any) || 'medium',
        masteryLevel: 0,
        mathFormula: c.mathFormula || undefined,
        codeSnippet: c.codeSnippet || undefined,
        codeLanguage: c.codeLanguage || undefined,
      }));

      const quizzes: QuizQuestion[] = (data.quizzes || []).slice(0, 30).map((q: any, i: number) => {
        const options = Array.isArray(q.options)
          ? q.options.map((o: any, oi: number) => ({
              id: o.id || `opt-${oi + 1}`,
              text: o.text || `Option ${oi + 1}`,
              isCorrect: Boolean(o.isCorrect),
            }))
          : [
              { id: 'opt-1', text: 'Option 1', isCorrect: true },
              { id: 'opt-2', text: 'Option 2', isCorrect: false },
            ];

        // Ensure at least one correct option
        if (!options.some((o) => o.isCorrect)) {
          options[0].isCorrect = true;
        }

        const correctOpt = options.find((o) => o.isCorrect) || options[0];

        return {
          id: `quiz-${deckId}-${i}`,
          deckId,
          type: 'multiple_choice' as const,
          prompt: q.prompt || `Practice Question ${i + 1}`,
          options,
          correctAnswerId: correctOpt.id,
          explanation: q.explanation || 'Step-by-step problem explanation.',
          hint: q.hint || undefined,
          mathLatex: q.mathLatex || undefined,
          codeBlock: q.codeBlock || undefined,
          codeLanguage: q.codeLanguage || undefined,
        };
      });

      let summary: StudySummary | undefined;
      if (data.summary || sessionData.recommendedSchedule) {
        summary = {
          id: `summary-${deckId}`,
          deckId,
          title: data.summary?.title || `Executive Summary & Study Plan: ${testContext.examTopic}`,
          summaryMarkdown: data.summary?.summaryMarkdown || 'Key concepts and day-by-day study roadmap breakdown.',
          keyConcepts: data.summary?.keyConcepts || [],
          formulaSheet: data.summary?.formulaSheet || [],
          codeSnippets: data.summary?.codeSnippets || [],
          schedule: sessionData.recommendedSchedule || [],
        };
      }

      if (onDeckCreated) {
        onDeckCreated(newDeck, cards, quizzes, summary);
      }

      if (onUpdateProfile && userProfile) {
        const schedLen = summary?.schedule?.length || testContext.daysUntilTest || 7;
        const targetDate = new Date();
        targetDate.setDate(targetDate.getDate() + schedLen);
        onUpdateProfile({
          ...userProfile,
          targetExamTitle: `${testContext.className}: ${testContext.examTopic}`,
          targetExamDate: targetDate.toISOString().split('T')[0],
        });
      }

      if (onAwardXp) {
        onAwardXp(150, 'Generated Complete Tailored Study Set');
      }

      setGeneratedResult({
        deck: newDeck,
        cardsCount: cards.length,
        quizCount: quizzes.length,
        hasSummary: Boolean(summary),
      });
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingMaterials(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#14261B] via-[#1B1D38] to-[#2B182B] border border-[#3E4E42] shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 relative overflow-hidden">
        {/* Ambient Glows */}
        <div className="absolute -top-12 -left-12 w-56 h-56 bg-[#8BA888]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[#8DA2FF]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-56 h-56 bg-[#C0A080]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-[#253A2C] via-[#2A2B4E] to-[#40283B] border border-[#8BA888]/50 flex items-center justify-center text-[#A8E8A8] shrink-0 shadow-lg shadow-[#8DA2FF]/15">
            <Compass className="w-6 h-6 text-[#A8E8A8]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-extrabold bg-gradient-to-r from-[#E8EAE8] via-[#D0D5FF] to-[#F5D8B8] bg-clip-text text-transparent">
                AI Study Coach
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-[#38281B] text-[#F5C896] text-[10px] font-black border border-[#63482B] flex items-center gap-1 shadow-sm">
                <Crown className="w-3 h-3 text-[#F5C896]" /> Premium
              </span>
              <span className="px-3 py-0.5 rounded-full bg-gradient-to-r from-[#213524] via-[#222544] to-[#3B2536] text-[#A8E8A8] text-[10px] font-extrabold border border-[#8BA888]/40 flex items-center gap-1 shadow-md">
                <Sparkles className="w-3 h-3 text-[#A8E8A8]" />
                Cognitive Diagnostic
              </span>
            </div>
            <p className="text-xs text-[#B8BBB8] mt-1">
              Personalized diagnostics & tailored study schedules
            </p>
          </div>
        </div>
      </div>

      {/* Free Tier Usage Warning */}
      {userPlan.tier === 'free' && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#1C2C1C] via-[#212138] to-[#2A1E27] border border-[#8BA888]/40 text-xs text-[#E8EAE8] flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#F5C896] shrink-0 animate-pulse" />
            <span>
              Free Tier: <strong>{userPlan.coachingSessionsUsedThisMonth}</strong> /{' '}
              {maxFreeSessions} AI Coach sessions used this month.
            </span>
          </div>
          <button
            onClick={onOpenUpgradeModal}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#C0A080] via-[#D4B89C] to-[#8DA2FF] text-[#0F110F] font-extrabold hover:brightness-110 text-[11px] shrink-0 transition-all shadow-md cursor-pointer"
          >
            Unlock Unlimited
          </button>
        </div>
      )}

      {/* Step 1: Exam & Class Intake Form */}
      <div className="p-6 rounded-3xl bg-gradient-to-b from-[#181C1A] via-[#141622] to-[#12111A] border border-[#2D3A35] space-y-5 shadow-2xl relative overflow-hidden">
        {/* Subtle top rainbow accent border line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8BA888] via-[#8DA2FF] to-[#C0A080]" />

        <div className="flex items-center justify-between border-b border-[#2D3A35] pb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#8BA888]" />
            <h3 className="text-sm font-extrabold text-[#E8EAE8]">
              1. Class & Upcoming Exam Diagnostic
            </h3>
          </div>
          <span className="text-[11px] text-[#8BA888] font-bold">
            Provide course details for custom coaching
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#A8AAA8]">
              Course / Class Name <span className="text-[#8BA888] font-bold">*</span>
            </label>
            <input
              type="text"
              value={testContext.className}
              onChange={(e) => setTestContext({ ...testContext, className: e.target.value })}
              placeholder="e.g. AP Physics C, Calculus II, Organic Chemistry"
              className="w-full bg-[#0F1310] border border-[#2D3A35] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl px-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#A8AAA8]">
              Topic Category
            </label>
            <div className="relative" ref={categoryRef}>
              <button
                type="button"
                onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                className="w-full bg-[#0F1310] hover:bg-[#161D18] border border-[#2D3A35] hover:border-[#8BA888]/50 focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl px-3.5 py-2.5 text-xs text-[#E8EAE8] font-semibold flex items-center justify-between transition-all cursor-pointer shadow-sm"
              >
                <span className="text-[#8BA888] font-bold">{testContext.category}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#A8AAA8] transition-transform duration-200 ${isCategoryOpen ? 'rotate-180 text-[#8BA888]' : ''}`} />
              </button>

              <AnimatePresence>
                {isCategoryOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 4, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto bg-[#121814]/95 backdrop-blur-xl border border-[#3E5042] rounded-2xl shadow-2xl p-1.5 space-y-1 custom-scrollbar"
                  >
                    {categoriesList.map((cat) => {
                      const isSelected = testContext.category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setTestContext({ ...testContext, category: cat as TopicCategory });
                            setIsCategoryOpen(false);
                            setHasGeneratedCurrentPlan(false);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-r from-[#1C3221] to-[#18281E] border border-[#8BA888]/50 text-[#E8EAE8] font-bold shadow'
                              : 'text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#1A261E]'
                          }`}
                        >
                          <span>{cat}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#8BA888]" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Pop-up Custom Category Text Box when 'Custom' option is selected */}
            {testContext.category === 'Custom' && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="pt-1.5"
              >
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => {
                    setCustomCategory(e.target.value);
                    setHasGeneratedCurrentPlan(false);
                  }}
                  placeholder="Type in your custom topic category..."
                  className="w-full bg-[#0F1310] border border-[#3E5042] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl px-3.5 py-2 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none transition-all shadow-inner"
                />
              </motion.div>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[#A8AAA8]">
              Exam Focus / Key Topics <span className="text-[#8BA888] font-bold">*</span>
            </label>
            <input
              type="text"
              value={testContext.examTopic}
              onChange={(e) => {
                setTestContext({ ...testContext, examTopic: e.target.value });
                setHasGeneratedCurrentPlan(false);
              }}
              placeholder="e.g. Integration by Parts, Vector Fields, Line Integrals & Green's Theorem"
              className="w-full bg-[#0F1310] border border-[#2D3A35] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl px-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-[#A8AAA8]">
              Target Score / Grade Goal
            </label>
            <input
              type="text"
              value={testContext.targetGoal || ''}
              onChange={(e) => {
                setTestContext({ ...testContext, targetGoal: e.target.value });
                setHasGeneratedCurrentPlan(false);
              }}
              placeholder="e.g. Score 90%+ / A Grade"
              className="w-full bg-[#0F1310] border border-[#2D3A35] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl px-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none transition-all"
            />
          </div>

          {/* New Control: Schedule Duration / Days Until Exam (1 to 30 Days) */}
          <div className="space-y-1.5 sm:col-span-2 p-3.5 rounded-2xl bg-[#0C120E] border border-[#233829] shadow-sm">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-[#E8EAE8] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#8BA888]" />
                <span>Days until test:</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#1C3221] text-[#4ADE80] text-xs font-black border border-[#3E6345]">
                  {testContext.daysUntilTest || 7} Days
                </span>
              </label>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <input
                type="range"
                min={1}
                max={30}
                step={1}
                value={testContext.daysUntilTest || 7}
                onChange={(e) => {
                  const d = Number(e.target.value);
                  setTestContext((prev) => ({
                    ...prev,
                    daysUntilTest: d,
                    testDate: `In ${d} days`,
                  }));
                  setHasGeneratedCurrentPlan(false);
                }}
                className="w-full accent-[#8BA888] cursor-pointer h-2 bg-[#1B241E] rounded-lg border border-[#2D3A35]"
              />
              <input
                type="number"
                min={1}
                max={30}
                value={testContext.daysUntilTest || 7}
                onChange={(e) => {
                  const d = Math.min(30, Math.max(1, Number(e.target.value) || 1));
                  setTestContext((prev) => ({
                    ...prev,
                    daysUntilTest: d,
                    testDate: `In ${d} days`,
                  }));
                  setHasGeneratedCurrentPlan(false);
                }}
                className="w-16 bg-[#0F1310] border border-[#2D3A35] focus:border-[#8BA888] rounded-xl px-2 py-1 text-center text-xs text-[#E8EAE8] font-extrabold focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Interactive Slider for Current Level of Understanding with Vivid Gradient */}
        <div className="space-y-2 p-4.5 rounded-2xl bg-gradient-to-r from-[#121815] via-[#121320] to-[#1C1217] border border-[#2D3A35] shadow-inner">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#E8EAE8] flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-[#8BA888]" />
              <span>Current Level of Understanding:</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border shadow-sm ${
                testContext.understandingLevel >= 8
                  ? 'bg-[#1C3221] text-[#4ADE80] border-[#3E6345]'
                  : testContext.understandingLevel >= 5
                  ? 'bg-[#1F2238] text-[#8DA2FF] border-[#2D3256]'
                  : 'bg-[#3B1F1A] text-[#F87171] border-[#632D28]'
              }`}>
                {testContext.understandingLevel} / 10
              </span>
            </label>
            <span className="text-[11px] text-[#A8AAA8]">
              {testContext.understandingLevel >= 8 ? '🎯 High Confidence' : testContext.understandingLevel >= 5 ? '⚡ Moderate Mastery' : '🆘 Needs Intensive Work'}
            </span>
          </div>

          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={testContext.understandingLevel}
            onChange={(e) => {
              setTestContext({ ...testContext, understandingLevel: Number(e.target.value) });
              setHasGeneratedCurrentPlan(false);
            }}
            className="w-full accent-[#8BA888] cursor-pointer h-2.5 bg-[#1B241E] rounded-lg border border-[#2D3A35]"
          />
        </div>

        {/* Class notes, lecture, slides, photos and more (Required) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#A8AAA8] flex items-center gap-1.5">
              <span>Class notes, lecture, slides, photos and more</span>
              <span className="text-[#F87171] text-[11px] font-black">* Required</span>
            </label>
            {attachedPhotos.length > 0 && (
              <span className="text-[11px] text-[#4ADE80] font-bold flex items-center gap-1">
                <ImageIcon className="w-3.5 h-3.5 text-[#4ADE80]" />
                {attachedPhotos.length} photo{attachedPhotos.length > 1 ? 's' : ''} attached
              </span>
            )}
          </div>

          <textarea
            rows={3}
            value={testContext.classNotes || ''}
            onChange={(e) => {
              setTestContext({ ...testContext, classNotes: e.target.value });
              setHasGeneratedCurrentPlan(false);
            }}
            placeholder="Paste syllabus topics, lecture slide bullet points, key questions, or import photos below..."
            className="w-full bg-[#0F1310] border border-[#2D3A35] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl p-3 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none transition-all custom-scrollbar"
          />

          {/* Photo Import Button & Previews */}
          <div className="space-y-2 pt-1">
            <input
              type="file"
              ref={photoInputRef}
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="px-4 py-2.5 rounded-xl bg-[#1B2B1D] hover:bg-[#253B28] text-[#8BA888] hover:text-[#E8EAE8] border border-[#2E4A32] hover:border-[#8BA888]/50 text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer shadow-sm active:scale-98"
            >
              <ImageIcon className="w-4 h-4 text-[#8BA888]" />
              <span>Import Photos from Laptop / Phone</span>
              <Upload className="w-3.5 h-3.5 opacity-70 ml-1" />
            </button>

            {attachedPhotos.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {attachedPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative group rounded-xl overflow-hidden border border-[#3E5042] bg-[#0F1310] p-1.5 flex items-center gap-2 shadow-md pr-8"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.name}
                      className="w-8 h-8 object-cover rounded-lg border border-[#2D3A35]"
                    />
                    <span className="text-[11px] font-semibold text-[#E8EAE8] max-w-[130px] truncate">
                      {photo.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removePhoto(photo.id)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-[#2A1E1E] hover:bg-[#3F1A1C] text-[#F87171] transition-all cursor-pointer"
                      title="Remove photo"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {(() => {
          const hasNotesOrPhotos = (testContext.classNotes?.trim().length ?? 0) > 0 || attachedPhotos.length > 0;
          const canGenerate =
            !isLoadingPlan &&
            testContext.className.trim().length > 0 &&
            testContext.examTopic.trim().length > 0 &&
            hasNotesOrPhotos &&
            !hasGeneratedCurrentPlan;

          return (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
              {!hasNotesOrPhotos ? (
                <p className="text-[11px] text-[#F5C896] font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-[#F5C896] shrink-0" />
                  <span>Please enter class notes or import photo(s) to enable schedule creation.</span>
                </p>
              ) : (
                <p className="text-[11px] text-[#8BA888] font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                  <span>
                    {(testContext.classNotes?.trim().length ?? 0) > 0 && attachedPhotos.length > 0
                      ? 'Text notes and photos provided for AI vision processing!'
                      : attachedPhotos.length > 0
                      ? `${attachedPhotos.length} photo(s) attached for AI vision processing!`
                      : 'Class notes provided!'}
                  </span>
                </p>
              )}

              <div className="ml-auto">
                <button
                  onClick={handleGeneratePlan}
                  disabled={!canGenerate}
                  className={`px-6 py-3 rounded-2xl font-black text-xs flex items-center gap-2 transition-all shadow-xl cursor-pointer ${
                    hasGeneratedCurrentPlan
                      ? 'bg-[#18211A] text-[#607564] border border-[#28382B] cursor-not-allowed opacity-75 shadow-none'
                      : !canGenerate
                      ? 'bg-[#1F2621] text-[#6B756E] border border-[#2D3A35] cursor-not-allowed shadow-none'
                      : 'bg-gradient-to-r from-[#8BA888] via-[#8DA2FF] to-[#C0A080] hover:brightness-110 text-[#080B08] shadow-[#8BA888]/20'
                  }`}
                >
                  {isLoadingPlan ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#080B08]" />
                      <span>Designing Tailored Study Plan & Processing Vision...</span>
                    </>
                  ) : hasGeneratedCurrentPlan ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                      <span>Study Schedule Created (Update info above to edit)</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 fill-[#080B08]" />
                      <span>Create Tailored AI Study Schedule</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Step 2: Tailored AI Study Schedule Roadmap Calendar */}
      {sessionData && (
        <div className="space-y-6 animate-fadeIn">
          {/* Calendar-Like Schedule Layout */}
          <div className="p-6 rounded-3xl bg-gradient-to-b from-[#181C1A] via-[#141622] to-[#12111A] border border-[#2D3A35] space-y-4 shadow-2xl">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#2D3A35] pb-3">
              <h3 className="text-base font-extrabold text-[#E8EAE8] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#8DA2FF]" />
                <span>Tailored AI Study Schedule Roadmap</span>
              </h3>
              <span className="text-xs text-[#8DA2FF] font-semibold">
                Calendar View • Tap any day to inspect summary & add tutor requests
              </span>
            </div>

            {/* Calendar Grid View (No timestamps) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {sessionData.recommendedSchedule.map((item, idx) => {
                const isExpanded = expandedDayIndex === idx;

                const dayPillStyles = [
                  'bg-[#1C3221] text-[#4ADE80] border-[#3E6345]', // Day 1
                  'bg-[#1F2238] text-[#8DA2FF] border-[#2D3256]', // Day 2
                  'bg-[#38281B] text-[#F5C896] border-[#63482B]', // Day 3
                  'bg-[#381B28] text-[#FF8A8A] border-[#632B45]', // Day 4
                  'bg-[#331D38] text-[#C084FC] border-[#532B5C]', // Day 5
                ];
                const currentPill = dayPillStyles[idx % dayPillStyles.length];

                return (
                  <div
                    key={idx}
                    onClick={() => setExpandedDayIndex(isExpanded ? null : idx)}
                    className={`p-4 rounded-2xl transition-all border cursor-pointer flex flex-col justify-between ${
                      item.isCompleted
                        ? 'bg-[#0E1B12] border-[#315738] hover:border-[#4ADE80] shadow-md'
                        : isExpanded
                        ? 'border-[#8DA2FF] bg-[#141829] shadow-xl ring-1 ring-[#8DA2FF]/40'
                        : 'bg-[#0E1210] border-[#253229] hover:border-[#8BA888]/60 hover:bg-[#121714]'
                    }`}
                  >
                    <div>
                      {/* Header Badge Row */}
                      <div className="flex items-center justify-between border-b border-[#253229] pb-2.5 mb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-3 py-1 rounded-xl text-xs font-black border shadow-sm ${currentPill}`}>
                            {item.day}
                          </span>
                          <span className="text-[10px] text-[#A8AAA8] font-semibold">
                            {item.category}
                          </span>
                          {item.isCompleted && (
                            <span className="px-2 py-0.5 rounded-md bg-[#1C3A23] text-[#4ADE80] text-[10px] font-black border border-[#3A6B44] flex items-center gap-1">
                              <Check className="w-3 h-3 text-[#4ADE80]" />
                              <span>Done</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#281C12] text-[#F5C896] text-[11px] font-bold border border-[#523A23]">
                            <Clock className="w-3 h-3 text-[#F59E0B]" />
                            <span>{item.durationMins} mins</span>
                          </div>

                          {/* Checkmark Completion Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleDayCompletion(idx);
                            }}
                            className={`px-2.5 py-1 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 ${
                              item.isCompleted
                                ? 'bg-[#1C3A23] hover:bg-[#254A2E] text-[#4ADE80] border border-[#3A6B44]'
                                : 'bg-[#18211A] hover:bg-[#223025] text-[#8BA888] hover:text-[#E8EAE8] border border-[#2B3A2E]'
                            }`}
                            title={item.isCompleted ? 'Mark day as incomplete' : 'Mark day as completed'}
                          >
                            <CheckCircle2 className={`w-3.5 h-3.5 ${item.isCompleted ? 'text-[#4ADE80] fill-[#4ADE80]/20' : 'text-[#8BA888]'}`} />
                            <span>{item.isCompleted ? 'Completed' : 'Mark Done'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Main Simple Straightforward Planned Task Explanation */}
                      <div className="space-y-1.5 mb-3">
                        <h4 className="text-xs font-black text-[#E8EAE8] leading-snug">
                          {item.task}
                        </h4>
                        <p className="text-[11px] text-[#A8AAA8] leading-relaxed">
                          {item.method ? `Method: ${item.method}` : 'Focused active recall and targeted revision.'}
                        </p>
                      </div>
                    </div>

                    {/* Expand Indicator Footer */}
                    <div className="text-[10px] text-[#8DA2FF] font-bold flex items-center justify-between pt-2 border-t border-[#253229]/60">
                      <span>{isExpanded ? 'Hide Quick Summary' : 'Click for Quick Plan & Tutor Requests'}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                    </div>

                    {/* Expanded Content: Quick Plan Summary & Requests for Tutor */}
                    {isExpanded && (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-3 pt-3 border-t border-[#2A3654] space-y-3 text-xs text-[#E8EAE8] animate-fadeIn"
                      >
                        <div className="p-3 rounded-xl bg-[#0B0F1C] border border-[#1E2942] space-y-2.5">
                          {(() => {
                            const dayResources = (item.plannedResources && item.plannedResources.length > 0)
                              ? item.plannedResources
                              : [
                                  'Active Recall Flashcards Deck',
                                  'Interactive Practice Quiz',
                                  'Executive Concept Summary',
                                  'Lecture Notes & Slide Review',
                                ];

                            return (
                              <>
                                <div className="flex items-center justify-between border-b border-[#1E2942]/80 pb-2">
                                  <span className="text-[10px] font-extrabold text-[#8DA2FF] uppercase tracking-wider flex items-center gap-1.5">
                                    <Zap className="w-3.5 h-3.5 text-[#8DA2FF]" />
                                    <span>Quick Plan Summary for {item.day}</span>
                                  </span>
                                  <span className="px-2.5 py-0.5 rounded-full bg-[#18233C] border border-[#2E3D60] text-[10px] font-black text-[#A0B3FF]">
                                    {dayResources.length} Planned {dayResources.length === 1 ? 'Resource' : 'Resources'}
                                  </span>
                                </div>

                                <p className="text-[11px] text-[#D0D5FF] leading-relaxed font-medium">
                                  <strong className="text-[#E8EAE8]">Focus:</strong> {item.task} ({item.category})
                                </p>

                                <div className="space-y-1.5 pt-0.5">
                                  <span className="text-[10px] font-extrabold text-[#8BA888] uppercase tracking-wider block">
                                    Planned Study Resources ({dayResources.length}):
                                  </span>
                                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {dayResources.map((resItem, resIdx) => (
                                      <li
                                        key={resIdx}
                                        className="px-2.5 py-1.5 rounded-lg bg-[#111728] border border-[#212D4A] text-[11px] font-semibold text-[#E8EAE8] flex items-center gap-2 shadow-xs"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                                        <span className="truncate">{resItem}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </>
                            );
                          })()}
                        </div>

                        {/* Replaced Custom Day Notes with Requests / Info for Tutor? */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-extrabold text-[#F5C896] uppercase tracking-wider flex items-center gap-1">
                            <HelpCircle className="w-3.5 h-3.5 text-[#F5C896]" />
                            <span>Requests / Info for Tutor?</span>
                          </label>
                          <input
                            type="text"
                            value={item.userNotes || ''}
                            onChange={(e) => {
                              const updatedSchedule = [...sessionData.recommendedSchedule];
                              updatedSchedule[idx] = { ...updatedSchedule[idx], userNotes: e.target.value };
                              updateSessionData({ ...sessionData, recommendedSchedule: updatedSchedule });
                            }}
                            placeholder="Add specific formula focus, problem preferences or questions for your tutor..."
                            className="w-full bg-[#0A0D18] border border-[#2A3654] focus:border-[#8DA2FF] rounded-xl px-3 py-2 text-xs text-[#E8EAE8] placeholder-[#5A6380] focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Step 3: Reworked Box 3 - Generate Material */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-[#18271B] via-[#1A1B33] to-[#2B1B26] border border-[#3E5042] space-y-5 shadow-2xl relative overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#2D3A35] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#8BA888]" />
                <h3 className="text-base font-black text-[#E8EAE8]">
                  3. Generate Material
                </h3>
              </div>
              <span className="px-3 py-0.5 rounded-full bg-[#1C3221] text-[#4ADE80] text-[10px] font-extrabold border border-[#3E6345]">
                AI Material Generator
              </span>
            </div>

            {/* Encouraging Greeting Box */}
            <div className="p-4 rounded-2xl bg-[#0D1811] border border-[#23472C] flex items-start gap-3.5 shadow-sm">
              <div className="w-9 h-9 rounded-xl bg-[#1C3221] border border-[#3E6345] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#4ADE80]" />
              </div>
              <div className="text-xs text-[#D0E5D0] leading-relaxed">
                <strong className="text-[#E8EAE8] block mb-1 text-sm font-extrabold">
                  Are you ready to create your schedule & study set?
                </strong>
                Your tailored study plan is set! Whenever you're ready, go ahead and click <span className="text-[#4ADE80] font-extrabold">"Generate Material"</span> below to create your full study deck with active-recall flashcards, practice quizzes, and an executive summary.
              </div>
            </div>

            {/* Specific Schedule Requests & Coach Instructions */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-extrabold text-[#8BA888] bg-[#121A14] px-2.5 py-1 rounded-lg border border-[#253829]">
                  Word limit: {getWordCount(scheduleRequestText)} / 200 words
                </span>
                <label className="text-xs font-bold text-[#E8EAE8] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#8DA2FF]" />
                  <span>Specific Schedule Requests for AI Coach</span>
                </label>
              </div>

              <textarea
                rows={3}
                value={scheduleRequestText}
                onChange={handleScheduleRequestChange}
                placeholder="Type specific requests about your schedule here (e.g., 'Emphasize integration formulas on Day 2, make Day 1 lighter, create 3 extra quizzes for Day 1')..."
                className="w-full bg-[#0D120E] border border-[#2D3A35] focus:border-[#8DA2FF] focus:ring-2 focus:ring-[#8DA2FF]/20 rounded-2xl p-3.5 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none transition-all custom-scrollbar"
              />

              {/* Submit Requests Button - Grey & Disabled unless user inputs text */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleAdjustSchedule}
                  disabled={!scheduleRequestText.trim() || isAdjustingSchedule}
                  className={`px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all ${
                    scheduleRequestText.trim() && !isAdjustingSchedule
                      ? 'bg-[#2B3E30] hover:bg-[#38533F] text-[#E8EAE8] border border-[#486C50] shadow-md cursor-pointer'
                      : 'bg-[#1D221E] text-[#606861] border border-[#29312A] cursor-not-allowed opacity-60'
                  }`}
                >
                  {isAdjustingSchedule ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#A8AAA8]" />
                      <span>Adjusting Schedule...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Schedule Adjustments</span>
                    </>
                  )}
                </button>

                {adjustScheduleSuccess && (
                  <span className="text-xs font-bold text-[#4ADE80] flex items-center gap-1.5 animate-fadeIn">
                    <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                    <span>Schedule & preferences updated by Coach!</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <span className="text-xs text-[#4ADE80] font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" /> Direct integration into your Study Library
              </span>

              {/* Animated Liquid Flow + Bouncing Button */}
              <button
                onClick={handleGenerateMaterials}
                disabled={isLoadingMaterials}
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-[#8BA888] via-[#8DA2FF] via-[#C0A080] to-[#8BA888] animate-liquid-flow animate-bounce-slow hover:scale-105 active:scale-98 disabled:opacity-40 text-[#080B08] font-black text-xs shadow-xl shadow-[#8BA888]/30 flex items-center justify-center gap-2.5 transition-all cursor-pointer border border-[#E8EAE8]/30"
              >
                {isLoadingMaterials ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-[#080B08]" />
                    <span>{statusText || 'Generating Material...'}</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 fill-[#080B08]" />
                    <span>Generate Material</span>
                    <Sparkles className="w-4 h-4 fill-[#080B08]" />
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Step 4: Success Result Card */}
          {generatedResult && (
            <div className="p-6 rounded-3xl bg-gradient-to-r from-[#17301C] via-[#1A2242] to-[#301C2A] border border-[#8BA888] space-y-4 shadow-2xl animate-fadeIn relative overflow-hidden">
              <div className="flex items-center gap-3.5 relative z-10">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#4ADE80] to-[#8BA888] text-[#080B08] flex items-center justify-center font-black text-2xl shrink-0 shadow-lg shadow-[#4ADE80]/20">
                  ✓
                </div>
                <div>
                  <h3 className="text-base font-black text-[#E8EAE8]">
                    Study Set Created & Saved to Your Study Library!
                  </h3>
                  <p className="text-xs text-[#4ADE80] font-extrabold mt-0.5">
                    "{generatedResult.deck.title}" is ready for active recall practice.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#090D0A]/90 border border-[#233827] text-center text-xs text-[#E8EAE8] relative z-10 shadow-inner">
                <div>
                  <span className="text-[10px] text-[#A8AAA8] font-semibold block">Flashcards</span>
                  <span className="font-black text-[#4ADE80]">{generatedResult.cardsCount} Cards</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#A8AAA8] font-semibold block">Quiz Questions</span>
                  <span className="font-black text-[#8DA2FF]">{generatedResult.quizCount} Questions</span>
                </div>
                <div>
                  <span className="text-[10px] text-[#A8AAA8] font-semibold block">Schedule</span>
                  <span className="font-black text-[#F5C896]">Custom Roadmap</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2 relative z-10">
                {onSelectDeck && (
                  <button
                    onClick={() => onSelectDeck(generatedResult.deck.id)}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8BA888] to-[#9EC09A] text-[#080B08] font-black text-xs flex items-center gap-2 hover:brightness-110 shadow-xl shadow-[#8BA888]/20 transition-all cursor-pointer"
                  >
                    <span>Open in Study Library</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
