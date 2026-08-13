import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { StudyDeck, Flashcard, QuizQuestion, StudySummary, CoachScheduleItem } from '../types';
import { FlashcardViewer } from './FlashcardViewer';
import { QuizViewer } from './QuizViewer';
import { MathCodeRenderer } from './MathCodeRenderer';
import {
  ArrowLeft,
  BookOpen,
  Layers,
  HelpCircle,
  MessageSquare,
  Sparkles,
  WifiOff,
  CheckCircle2,
  Clock,
  Tag,
  Trash2,
  Calendar,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Code2,
  Calculator,
  Target,
  Zap,
  Play,
  Eye,
  Filter,
} from 'lucide-react';

interface Props {
  deck: StudyDeck;
  flashcards: Flashcard[];
  quizzes: QuizQuestion[];
  summary?: StudySummary;
  onBack: () => void;
  onUpdateFlashcards: (deckId: string, updated: Flashcard[]) => void;
  onFinishQuizScore: (deckId: string, scorePercent: number) => void;
  onOpenTutorForDeck: (topic: string) => void;
  onDeleteDeck?: (deckId: string) => void;
  onAwardXp?: (amount: number, reason: string) => void;
  onGenerateMoreForTopic?: (topic: string) => void;
  isGuest?: boolean;
  onTriggerSoftSignup?: (deckTitle: string, reason: string) => void;
  onUpdateSummary?: (deckId: string, updatedSummary: StudySummary) => void;
}

export interface SubDeckGroup {
  id: string;
  title: string;
  description: string;
  badge: string;
  cards: Flashcard[];
}

export interface QuizModuleGroup {
  id: string;
  title: string;
  description: string;
  badge: string;
  questions: QuizQuestion[];
}

export const DeckDetailView: React.FC<Props> = ({
  deck,
  flashcards,
  quizzes,
  summary,
  onBack,
  onUpdateFlashcards,
  onFinishQuizScore,
  onOpenTutorForDeck,
  onDeleteDeck,
  onAwardXp,
  onGenerateMoreForTopic,
  isGuest,
  onTriggerSoftSignup,
  onUpdateSummary,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'flashcards' | 'quiz'>('overview');
  const [selectedFlashcardSubset, setSelectedFlashcardSubset] = useState<Flashcard[] | null>(null);
  const [selectedQuizSubset, setSelectedQuizSubset] = useState<QuizQuestion[] | null>(null);
  const [selectedSubDeckTitle, setSelectedSubDeckTitle] = useState<string>('');

  const [expandedFlashcardsDropdown, setExpandedFlashcardsDropdown] = useState(false);
  const [expandedQuizzesDropdown, setExpandedQuizzesDropdown] = useState(false);
  const [isSummaryDropdownOpen, setIsSummaryDropdownOpen] = useState(true);
  const [isFormulaDropdownOpen, setIsFormulaDropdownOpen] = useState(true);
  const [previewSubDeckId, setPreviewSubDeckId] = useState<string | null>(null);
  const [previewQuizModuleId, setPreviewQuizModuleId] = useState<string | null>(null);

  const getFirstIncompleteDayIndex = (
    schedule?: CoachScheduleItem[],
    completedMap?: Record<string, boolean>
  ) => {
    if (!schedule || schedule.length === 0) return 0;
    const idx = schedule.findIndex((item, i) => {
      const isDone = item.isCompleted || (completedMap && Boolean(completedMap[`day-${i}`]));
      return !isDone;
    });
    return idx !== -1 ? idx : 0;
  };

  const [dayUserNotes, setDayUserNotes] = useState<Record<string, string>>({});
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [completedDays, setCompletedDays] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (summary?.schedule) {
      summary.schedule.forEach((item, idx) => {
        if (item.isCompleted) {
          initial[`day-${idx}`] = true;
        }
      });
    }
    return initial;
  });

  const [expandedCalendarDay, setExpandedCalendarDay] = useState<number | null>(() => {
    return getFirstIncompleteDayIndex(summary?.schedule, completedDays);
  });

  React.useEffect(() => {
    if (summary?.schedule) {
      const initial: Record<string, boolean> = {};
      summary.schedule.forEach((item, idx) => {
        if (item.isCompleted) {
          initial[`day-${idx}`] = true;
        }
      });
      setCompletedDays(initial);
      const nextIncomplete = getFirstIncompleteDayIndex(summary.schedule, initial);
      setExpandedCalendarDay(nextIncomplete);
    }
  }, [summary]);

  const toggleDayCompletion = (dayIndex: number) => {
    const dayKey = `day-${dayIndex}`;
    const nextIsDone = !completedDays[dayKey];

    setCompletedDays((prev) => {
      const updatedMap = { ...prev, [dayKey]: nextIsDone };
      if (nextIsDone && expandedCalendarDay === dayIndex && summary?.schedule) {
        const nextIncomplete = getFirstIncompleteDayIndex(summary.schedule, updatedMap);
        setExpandedCalendarDay(nextIncomplete);
      }
      return updatedMap;
    });

    if (summary && onUpdateSummary) {
      const updatedSchedule = summary.schedule ? [...summary.schedule] : [];
      if (updatedSchedule[dayIndex]) {
        updatedSchedule[dayIndex] = {
          ...updatedSchedule[dayIndex],
          isCompleted: nextIsDone,
        };
        const updatedSummary: StudySummary = {
          ...summary,
          schedule: updatedSchedule,
        };
        onUpdateSummary(deck.id, updatedSummary);
      }
    }

    if (nextIsDone && onAwardXp) {
      const dayName = summary?.schedule?.[dayIndex]?.day || `Day ${dayIndex + 1}`;
      onAwardXp(20, `Completed ${dayName} study roadmap task`);
    }
  };

  // Helper to extract specific day resources (Flashcards & Quizzes)
  const getDayResources = (dayIndex: number) => {
    const dayNum = dayIndex + 1;
    const dayTagPatterns = [`day ${dayNum}`, `day${dayNum}`, `[day ${dayNum}`, `[day${dayNum}`];

    let dayCards = flashcards.filter((c) =>
      dayTagPatterns.some((p) => c.question.toLowerCase().includes(p) || c.answer.toLowerCase().includes(p))
    );
    if (dayCards.length === 0 && flashcards.length > 0) {
      const chunkSize = Math.max(1, Math.ceil(flashcards.length / (summary?.schedule?.length || 5)));
      dayCards = flashcards.slice(dayIndex * chunkSize, (dayIndex + 1) * chunkSize);
    }

    let dayQuizzes = quizzes.filter((q) =>
      dayTagPatterns.some((p) => q.prompt.toLowerCase().includes(p))
    );
    if (dayQuizzes.length === 0 && quizzes.length > 0) {
      const quizChunkSize = Math.max(1, Math.ceil(quizzes.length / (summary?.schedule?.length || 5)));
      dayQuizzes = quizzes.slice(dayIndex * quizChunkSize, (dayIndex + 1) * quizChunkSize);
    }

    return { dayCards, dayQuizzes };
  };

  const parseBoldText = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-bold text-[#E8EAE8]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  const renderFormattedSummary = (md: string) => {
    if (!md) return null;
    let cleaned = md;
    if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
      cleaned = cleaned.slice(1, -1);
    }
    cleaned = cleaned.replace(/\\n/g, '\n');

    // Split initial text by newlines
    const rawLines = cleaned
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    // Process lines: if any paragraph is over 160 characters and lacks headers/bullets, split into 1-2 sentence bullet cards
    const processedLines: string[] = [];
    for (const raw of rawLines) {
      if (
        raw.length > 160 &&
        !raw.startsWith('#') &&
        !raw.startsWith('-') &&
        !raw.startsWith('*') &&
        !/^\d+\./.test(raw)
      ) {
        const sentences = raw.split(/(?<=[.?!])\s+/);
        let currentChunk = '';
        for (const s of sentences) {
          if ((currentChunk + ' ' + s).length > 160 && currentChunk.length > 0) {
            processedLines.push('- ' + currentChunk.trim());
            currentChunk = s;
          } else {
            currentChunk = currentChunk ? `${currentChunk} ${s}` : s;
          }
        }
        if (currentChunk.trim()) {
          processedLines.push('- ' + currentChunk.trim());
        }
      } else {
        processedLines.push(raw);
      }
    }

    return (
      <div className="space-y-3.5 text-xs sm:text-sm text-[#D0E0D0] leading-relaxed">
        {processedLines.map((line, idx) => {
          const trimmed = line.trim();
          if (!trimmed) return null;

          if (trimmed.startsWith('#')) {
            const headerText = trimmed.replace(/^#+\s*/, '');
            return (
              <h3 key={idx} className="text-sm font-black text-[#E8EAE8] pt-3 pb-1.5 flex items-center gap-2 border-b border-[#2D3A30]">
                <Sparkles className="w-4 h-4 text-[#8BA888]" />
                <span>{headerText}</span>
              </h3>
            );
          }

          if (trimmed.startsWith('-') || trimmed.startsWith('*') || /^\d+\./.test(trimmed)) {
            const bulletContent = trimmed.replace(/^([-*]|\d+\.)\s*/, '');
            return (
              <div key={idx} className="p-3.5 sm:p-4 rounded-2xl bg-[#0C120E] border border-[#223528] flex items-start gap-3 shadow-sm hover:border-[#334D3A] transition-colors">
                <span className="w-2 h-2 rounded-full bg-[#8BA888] shrink-0 mt-1.5 shadow-sm shadow-[#8BA888]/50" />
                <div className="text-[#C8DAC8] text-xs leading-relaxed flex-1">
                  {parseBoldText(bulletContent)}
                </div>
              </div>
            );
          }

          return (
            <div key={idx} className="p-3.5 sm:p-4 rounded-2xl bg-[#0C120E] border border-[#223528] text-[#C8DAC8] text-xs leading-relaxed shadow-sm">
              {parseBoldText(trimmed)}
            </div>
          );
        })}
      </div>
    );
  };

  // Helper to partition flashcards into labeled sub-decks
  const getFlashcardSubDecks = (cards: Flashcard[]): SubDeckGroup[] => {
    if (!cards || cards.length === 0) return [];

    const day12 = cards.filter((c) => /\[Day 1|\[Day 2/i.test(c.question));
    const day34 = cards.filter((c) => /\[Day 3|\[Day 4/i.test(c.question));
    const day5Plus = cards.filter((c) => /\[Day 5|\[Review|\[Synthesis/i.test(c.question));

    if (day12.length > 0 || day34.length > 0 || day5Plus.length > 0) {
      const groups: SubDeckGroup[] = [];
      if (day12.length > 0) {
        groups.push({
          id: 'subdeck-day12',
          title: 'Sub-Deck 1: Day 1-2 Core Definitions & Notation',
          description: 'Master primary terminology, governing principles, and standard equations.',
          badge: `${day12.length} Cards`,
          cards: day12,
        });
      }
      if (day34.length > 0) {
        groups.push({
          id: 'subdeck-day34',
          title: 'Sub-Deck 2: Day 3-4 Step-by-Step Derivations & Edge Cases',
          description: 'Practice multi-step calculations, constraint checking, and problem solving.',
          badge: `${day34.length} Cards`,
          cards: day34,
        });
      }
      if (day5Plus.length > 0) {
        groups.push({
          id: 'subdeck-day5',
          title: 'Sub-Deck 3: Day 5 Synthesis & High-Yield Exam Priming',
          description: 'Final active recall practice, error logs, and time-management strategies.',
          badge: `${day5Plus.length} Cards`,
          cards: day5Plus,
        });
      }
      groups.push({
        id: 'subdeck-all',
        title: 'Master Deck: All Flashcards Combined',
        description: 'Comprehensive practice set covering the entire syllabus.',
        badge: `${cards.length} Cards`,
        cards: cards,
      });
      return groups;
    }

    // Fallback partitioning if no day tags
    const chunkSize = Math.max(2, Math.ceil(cards.length / 3));
    const deck1 = cards.slice(0, chunkSize);
    const deck2 = cards.slice(chunkSize, chunkSize * 2);
    const deck3 = cards.slice(chunkSize * 2);

    const groups: SubDeckGroup[] = [];
    if (deck1.length > 0) {
      groups.push({
        id: 'subdeck-1',
        title: 'Sub-Deck A: Foundations & Essential Terminology',
        description: 'Core concepts, baseline definitions, and foundational principles.',
        badge: `${deck1.length} Cards`,
        cards: deck1,
      });
    }
    if (deck2.length > 0) {
      groups.push({
        id: 'subdeck-2',
        title: 'Sub-Deck B: Formula Derivations & Problem Solving',
        description: 'Mathematical equations, algorithmic logic, and practical applications.',
        badge: `${deck2.length} Cards`,
        cards: deck2,
      });
    }
    if (deck3.length > 0) {
      groups.push({
        id: 'subdeck-3',
        title: 'Sub-Deck C: Complex Scenarios & Exam Edge Cases',
        description: 'Advanced synthesis, multi-step scenarios, and high-yield review.',
        badge: `${deck3.length} Cards`,
        cards: deck3,
      });
    }

    groups.push({
      id: 'subdeck-all',
      title: 'Master Deck: Full Flashcard Stack',
      description: 'All flashcards in one unified practice session.',
      badge: `${cards.length} Cards`,
      cards: cards,
    });

    return groups;
  };

  // Helper to partition quiz questions into labeled modules
  const getQuizSubModules = (qs: QuizQuestion[]): QuizModuleGroup[] => {
    if (!qs || qs.length === 0) return [];

    const day12 = qs.filter((q) => /\[Day 1|\[Day 2/i.test(q.prompt));
    const day34 = qs.filter((q) => /\[Day 3|\[Day 4/i.test(q.prompt));
    const day5 = qs.filter((q) => /\[Day 5|\[Review|\[Synthesis/i.test(q.prompt));

    if (day12.length > 0 || day34.length > 0 || day5.length > 0) {
      const modules: QuizModuleGroup[] = [];
      if (day12.length > 0) {
        modules.push({
          id: 'quiz-day12',
          title: 'Quiz Module 1: Diagnostic & Core Fundamentals',
          description: 'Test foundational understanding, variable definitions, and basic logic.',
          badge: `${day12.length} Questions`,
          questions: day12,
        });
      }
      if (day34.length > 0) {
        modules.push({
          id: 'quiz-day34',
          title: 'Quiz Module 2: Applied Derivations & Edge Cases',
          description: 'Evaluate multi-step calculations, common error traps, and boundary conditions.',
          badge: `${day34.length} Questions`,
          questions: day34,
        });
      }
      if (day5.length > 0) {
        modules.push({
          id: 'quiz-day5',
          title: 'Quiz Module 3: Timed Mock Exam & Strategy',
          description: 'Pacing practice, synthesis questions, and exam-level readiness check.',
          badge: `${day5.length} Questions`,
          questions: day5,
        });
      }
      modules.push({
        id: 'quiz-all',
        title: 'Full Practice Quiz: All Questions Combined',
        description: 'Comprehensive timed testing experience with detailed explanations.',
        badge: `${qs.length} Questions`,
        questions: qs,
      });
      return modules;
    }

    const chunkSize = Math.max(2, Math.ceil(qs.length / 3));
    const q1 = qs.slice(0, chunkSize);
    const q2 = qs.slice(chunkSize, chunkSize * 2);
    const q3 = qs.slice(chunkSize * 2);

    const modules: QuizModuleGroup[] = [];
    if (q1.length > 0) {
      modules.push({
        id: 'quiz-mod-1',
        title: 'Quiz Module 1: Foundations & Definitions Test',
        description: 'Check baseline knowledge and key terminology.',
        badge: `${q1.length} Questions`,
        questions: q1,
      });
    }
    if (q2.length > 0) {
      modules.push({
        id: 'quiz-mod-2',
        title: 'Quiz Module 2: Applied Analysis & Problem Solving',
        description: 'Multi-step question solving and practical application.',
        badge: `${q2.length} Questions`,
        questions: q2,
      });
    }
    if (q3.length > 0) {
      modules.push({
        id: 'quiz-mod-3',
        title: 'Quiz Module 3: Advanced Synthesis & Exam Prep',
        description: 'High-yield challenge questions and tricky edge cases.',
        badge: `${q3.length} Questions`,
        questions: q3,
      });
    }

    modules.push({
      id: 'quiz-all',
      title: 'Full Practice Quiz: Complete Exam Simulation',
      description: 'Test yourself across all questions with instant scoring feedback.',
      badge: `${qs.length} Questions`,
      questions: qs,
    });

    return modules;
  };

  const flashcardSubDecks = getFlashcardSubDecks(flashcards);
  const quizSubModules = getQuizSubModules(quizzes);

  return (
    <AnimatePresence mode="wait">
      {activeTab === 'flashcards' ? (
        <motion.div
          key="view-flashcards"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <FlashcardViewer
            flashcards={selectedFlashcardSubset || flashcards}
            deckTitle={selectedSubDeckTitle || deck.title}
            onFinishStudy={(updated) => onUpdateFlashcards(deck.id, updated)}
            onBack={() => {
              setSelectedFlashcardSubset(null);
              setSelectedSubDeckTitle('');
              setActiveTab('overview');
            }}
            onAwardXp={onAwardXp}
            onGenerateMoreForTopic={onGenerateMoreForTopic}
          />
        </motion.div>
      ) : activeTab === 'quiz' ? (
        <motion.div
          key="view-quiz"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          <QuizViewer
            questions={selectedQuizSubset || quizzes}
            deckTitle={selectedSubDeckTitle || deck.title}
            onFinishQuiz={(score) => onFinishQuizScore(deck.id, score)}
            onBack={() => {
              setSelectedQuizSubset(null);
              setSelectedSubDeckTitle('');
              setActiveTab('overview');
            }}
          />
        </motion.div>
      ) : (
        <motion.div
          key="view-overview"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6"
        >
          {/* Top Bar Navigation */}
          <div className="flex items-center justify-between">
            <motion.button
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={onBack}
              className="flex items-center gap-1.5 text-xs text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Library</span>
            </motion.button>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-[#1F2E21] text-[#8BA888] border border-[#3A523D] text-xs font-bold">
                {deck.category}
              </span>
              {deck.isOfflineSaved && (
                <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-[#202821] text-[#8BA888] border border-[#3A523D] text-xs font-medium">
                  <WifiOff className="w-3.5 h-3.5 text-[#8BA888]" />
                  <span>Offline Ready</span>
                </span>
              )}
              {onDeleteDeck && (
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowDeleteConfirm(true)}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#2D1A1A] hover:bg-[#3D1A1A] border border-[#5A2828] text-xs font-bold text-[#E8A8A8] transition-colors shadow-sm ml-2"
                  title="Delete this study set"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Delete Stack</span>
                </motion.button>
              )}
            </div>
          </div>

          {/* Soft Signup Banner for Guest Users */}
          {isGuest && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-2xl bg-gradient-to-r from-[#1C2C1C] via-[#161916] to-[#201C24] border border-[#3E4A3E] text-xs flex flex-col sm:flex-row items-center justify-between gap-3 shadow-md"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#233523] border border-[#4A7246] text-[#8BA888] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 fill-[#8BA888]" />
                </div>
                <div>
                  <span className="font-bold text-[#E8EAE8] block text-sm">You are in Guest Mode</span>
                  <span className="text-[#A8AAA8]">Save this custom deck permanently & track your streak with a free account.</span>
                </div>
              </div>
              <button
                onClick={() => onTriggerSoftSignup?.(deck.title, 'save_deck')}
                className="px-5 py-2.5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-bold text-xs shrink-0 shadow-lg transition-all flex items-center gap-2 cursor-pointer"
              >
                <span>Save Deck Free</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}

          {/* Delete Confirmation Modal */}
          <AnimatePresence>
            {showDeleteConfirm && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 bg-[#0F110F]/80 backdrop-blur-sm flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.92, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92, y: 15 }}
                  transition={{ duration: 0.2 }}
                  className="bg-[#161916] border border-[#2D322D] rounded-2xl p-6 max-w-sm w-full space-y-4 text-center shadow-2xl"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#2D1A1A] border border-[#5A2828] text-[#E8A8A8] flex items-center justify-center mx-auto">
                    <Trash2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-[#E8EAE8]">Delete Study Stack?</h3>
                    <p className="text-xs text-[#A8AAA8]">
                      Are you sure you want to delete <strong className="text-[#E8EAE8]">"{deck.title}"</strong>? This will remove all associated flashcards and quizzes permanently.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="flex-1 py-2.5 rounded-xl bg-[#232823] hover:bg-[#2D322D] text-xs font-bold text-[#E8EAE8] border border-[#3E4A3E] transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        if (onDeleteDeck) {
                          onDeleteDeck(deck.id);
                        }
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#5A2828] hover:bg-[#7A3232] text-xs font-bold text-white transition-all shadow-lg"
                    >
                      Delete
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Deck Hero Header */}
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#1C2C1E] via-[#161916] to-[#202538] border border-[#3E5240] space-y-4 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-[#8BA888]/15 via-[#8DA2FF]/10 to-transparent rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black text-[#8BA888] uppercase tracking-wider bg-[#0F1410] px-3 py-1 rounded-full border border-[#2B3D2E] flex items-center gap-1.5">
                  <Zap className="w-3 h-3 text-[#8BA888]" />
                  {deck.topic}
                </span>
                <span className="text-[10px] font-black text-[#8DA2FF] uppercase tracking-wider bg-[#101426] px-3 py-1 rounded-full border border-[#27325C] flex items-center gap-1.5">
                  <Layers className="w-3 h-3 text-[#8DA2FF]" />
                  {flashcards.length} Flashcards &bull; {quizzes.length} Quizzes
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#E8EAE8] leading-snug">
                {deck.title}
              </h1>
              <p className="text-xs sm:text-sm text-[#A8AAA8] leading-relaxed max-w-3xl">
                {deck.description}
              </p>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 pt-1 relative z-10">
              {deck.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F110F] text-[#A8AAA8] text-[11px] font-medium border border-[#2D322D]"
                >
                  <Tag className="w-3 h-3 text-[#8BA888]" />
                  <span>{tag}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Study Hub Quick Navigation Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
            <button
              onClick={() => {
                const el = document.getElementById('calendar-roadmap-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-xl bg-[#1C2C1E] hover:bg-[#283F2C] text-[#4ADE80] text-xs font-black border border-[#2D4D31] flex items-center gap-2 shrink-0 transition-all cursor-pointer shadow-md"
            >
              <Calendar className="w-4 h-4 text-[#4ADE80]" />
              <span>Calendar Roadmap</span>
            </button>

            <button
              onClick={() => setExpandedFlashcardsDropdown((prev) => !prev)}
              className="px-4 py-2 rounded-xl bg-[#121B14] hover:bg-[#1A281E] text-[#E8EAE8] text-xs font-bold border border-[#273B2A] flex items-center gap-2 shrink-0 transition-all cursor-pointer"
            >
              <Layers className="w-4 h-4 text-[#8BA888]" />
              <span>Flashcard Decks ({flashcards.length})</span>
              {expandedFlashcardsDropdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            <button
              onClick={() => setExpandedQuizzesDropdown((prev) => !prev)}
              className="px-4 py-2 rounded-xl bg-[#12162B] hover:bg-[#1C2344] text-[#8DA2FF] text-xs font-bold border border-[#28335E] flex items-center gap-2 shrink-0 transition-all cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#8DA2FF]" />
              <span>Quiz Modules ({quizzes.length})</span>
              {expandedQuizzesDropdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {summary?.formulaSheet && summary.formulaSheet.length > 0 && (
              <button
                onClick={() => {
                  const el = document.getElementById('formula-sheet-section');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-4 py-2 rounded-xl bg-[#261E14] hover:bg-[#382B1D] text-[#F5C896] text-xs font-bold border border-[#523C27] flex items-center gap-2 shrink-0 transition-all cursor-pointer"
              >
                <Calculator className="w-4 h-4 text-[#F5C896]" />
                <span>Formula Sheet ({summary.formulaSheet.length})</span>
              </button>
            )}

            <button
              onClick={() => onOpenTutorForDeck(deck.topic)}
              className="px-4 py-2 rounded-xl bg-[#241B26] hover:bg-[#38263D] text-[#E5A8E5] text-xs font-bold border border-[#54305E] flex items-center gap-2 shrink-0 transition-all cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#E5A8E5]" />
              <span>Ask AI Tutor</span>
            </button>
          </div>

          {/* SECTION 1: Spacious 5-Day Study Calendar View */}
          {summary?.schedule && summary.schedule.length > 0 && (
            <div id="calendar-roadmap-section" className="p-6 sm:p-8 rounded-3xl bg-gradient-to-b from-[#141A15] via-[#101411] to-[#0D100E] border border-[#2B3E2F] space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#25382A] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#1D3222] text-[#4ADE80] border border-[#325A38] flex items-center justify-center shrink-0 shadow-lg">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-[#E8EAE8] flex items-center gap-2">
                      5-Day Tailored Study Roadmap Calendar
                    </h2>
                    <p className="text-xs text-[#A8AAA8]">
                      Click any day card to expand all generated flashcards, quizzes, and tutor methods for that day.
                    </p>
                  </div>
                </div>

                <div className="px-3.5 py-1.5 rounded-xl bg-[#1C2C1F] text-[#4ADE80] text-xs font-black border border-[#2D4D32] self-start sm:self-auto flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                  <span>{Object.values(completedDays).filter(Boolean).length} of {summary.schedule.length} Days Complete</span>
                </div>
              </div>

              {/* 5-Day Calendar Grid Layout (Spacious 3-Column / 2-Column Grid) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {summary.schedule.map((item, idx) => {
                  const dayKey = `day-${idx}`;
                  const isDone = Boolean(completedDays[dayKey]);
                  const isExpanded = expandedCalendarDay === idx;
                  const { dayCards, dayQuizzes } = getDayResources(idx);

                  const dayColors = [
                    { pill: 'bg-[#1C3221] text-[#4ADE80] border-[#3E6345]', border: 'border-[#2D4D33]' },
                    { pill: 'bg-[#1F2238] text-[#8DA2FF] border-[#2D3256]', border: 'border-[#272D4D]' },
                    { pill: 'bg-[#281C12] text-[#F5C896] border-[#523A23]', border: 'border-[#4D3622]' },
                    { pill: 'bg-[#251829] text-[#E5A8E5] border-[#502E5C]', border: 'border-[#4A2657]' },
                    { pill: 'bg-[#122A2B] text-[#5EEAD4] border-[#235052]', border: 'border-[#1E4B4D]' },
                  ];
                  const colorScheme = dayColors[idx % dayColors.length];

                  return (
                    <motion.div
                      key={idx}
                      onClick={() => setExpandedCalendarDay(isExpanded ? null : idx)}
                      className={`p-5 rounded-2xl transition-all border cursor-pointer flex flex-col justify-between space-y-4 relative ${
                        isExpanded
                          ? 'bg-[#141B16] border-[#8BA888] shadow-2xl ring-2 ring-[#8BA888]/40'
                          : isDone
                          ? 'bg-[#0E1510] border-[#1E2D20] opacity-85'
                          : 'bg-[#111612] border-[#223325] hover:border-[#38523C] hover:bg-[#151D17]'
                      }`}
                    >
                      <div>
                        {/* Day Header Row */}
                        <div className="flex items-center justify-between border-b border-[#233326] pb-3 mb-3">
                          <div className="flex items-center gap-2">
                            <span className={`px-3 py-1 rounded-xl text-xs font-black border shadow-sm ${colorScheme.pill}`}>
                              {item.day}
                            </span>
                            {item.method && (
                              <span className="text-[10px] text-[#A8AAA8] font-bold bg-[#18221A] px-2 py-0.5 rounded-lg border border-[#273B2A]">
                                {item.method}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-[#F5C896] font-bold flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#F59E0B]" />
                              {item.durationMins}m
                            </span>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleDayCompletion(idx);
                              }}
                              className={`p-1 rounded-lg border transition-all ${
                                isDone
                                  ? 'bg-[#4ADE80] border-[#4ADE80] text-[#080B08]'
                                  : 'border-[#2D4532] bg-[#0A0E0B] text-[#A8AAA8] hover:border-[#4ADE80]'
                              }`}
                              title={isDone ? 'Mark Day Incomplete' : 'Mark Day Completed'}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Task Title */}
                        <div className="space-y-1">
                          <h3 className={`text-xs sm:text-sm font-extrabold leading-snug ${isDone ? 'line-through text-[#8BA888]' : 'text-[#E8EAE8]'}`}>
                            {item.task}
                          </h3>
                        </div>
                      </div>

                      {/* Expand / Collapse Indicator Footer */}
                      <div className="pt-2 border-t border-[#233326] flex items-center justify-between text-[11px] font-bold text-[#8BA888]">
                        <span className="flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-[#8BA888]" />
                          {isExpanded ? 'Hide Day Resources' : 'Expand Day Resources & Methods'}
                        </span>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </div>

                      {/* EXPANDED DAY CONTENT PANEL */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            onClick={(e) => e.stopPropagation()}
                            className="pt-3 border-t border-[#2A3F30] space-y-3 text-xs text-[#E8EAE8]"
                          >
                            {/* Focus Topics Pill List */}
                            {item.focusTopics && item.focusTopics.length > 0 && (
                              <div className="space-y-1">
                                <span className="text-[10px] font-black text-[#8BA888] uppercase tracking-wider block">
                                  High Yield Focus Topics for {item.day}:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {item.focusTopics.map((top, ti) => (
                                    <span key={ti} className="px-2.5 py-1 rounded-xl bg-[#192A1D] text-[#D0E5D0] text-[10px] font-semibold border border-[#2D4A32]">
                                      • {top}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Accessible Generated Resources & Study Methods for Day X */}
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[10px] font-black text-[#8DA2FF] uppercase tracking-wider block">
                                ⚡ Accessible Study Methods & Resources:
                              </span>

                              <div className="grid grid-cols-1 gap-2">
                                {/* Practice Day Flashcards Button */}
                                <button
                                  onClick={() => {
                                    if (dayCards.length > 0) {
                                      setSelectedFlashcardSubset(dayCards);
                                      setSelectedSubDeckTitle(`${item.day}: ${item.task}`);
                                    }
                                    setActiveTab('flashcards');
                                  }}
                                  className="w-full p-2.5 rounded-xl bg-[#1A331E] hover:bg-[#254A2B] text-[#4ADE80] font-bold text-xs border border-[#325E38] transition-all flex items-center justify-between shadow-sm cursor-pointer"
                                >
                                  <div className="flex items-center gap-2">
                                    <Layers className="w-4 h-4 text-[#4ADE80]" />
                                    <span>Practice {item.day} Flashcards</span>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-lg bg-[#122415] text-[#4ADE80] text-[10px] font-black border border-[#2D4D31]">
                                    {dayCards.length} Cards
                                  </span>
                                </button>

                                {/* Take Day Quiz Button */}
                                <button
                                  onClick={() => {
                                    if (dayQuizzes.length > 0) {
                                      setSelectedQuizSubset(dayQuizzes);
                                      setSelectedSubDeckTitle(`${item.day}: ${item.task}`);
                                    }
                                    setActiveTab('quiz');
                                  }}
                                  className="w-full p-2.5 rounded-xl bg-[#1A2242] hover:bg-[#263261] text-[#8DA2FF] font-bold text-xs border border-[#2D3B73] transition-all flex items-center justify-between shadow-sm cursor-pointer"
                                >
                                  <div className="flex items-center gap-2">
                                    <HelpCircle className="w-4 h-4 text-[#8DA2FF]" />
                                    <span>Take {item.day} Interactive Quiz</span>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-lg bg-[#12182E] text-[#8DA2FF] text-[10px] font-black border border-[#25325C]">
                                    {dayQuizzes.length} Questions
                                  </span>
                                </button>

                                {/* Ask AI Tutor Button */}
                                <button
                                  onClick={() => onOpenTutorForDeck(`${item.day}: ${item.task}`)}
                                  className="w-full p-2.5 rounded-xl bg-[#2B1B2A] hover:bg-[#3D253B] text-[#E5A8E5] font-bold text-xs border border-[#522E50] transition-all flex items-center justify-between shadow-sm cursor-pointer"
                                >
                                  <div className="flex items-center gap-2">
                                    <MessageSquare className="w-4 h-4 text-[#E5A8E5]" />
                                    <span>Discuss {item.day} Topic with AI Tutor</span>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-lg bg-[#1D111C] text-[#E5A8E5] text-[10px] font-black border border-[#452342]">
                                    Instant Q&A
                                  </span>
                                </button>
                              </div>
                            </div>

                            {/* User Custom Notes / Questions for Tutor */}
                            <div className="space-y-1 pt-1">
                              <label className="text-[10px] font-black text-[#F5C896] uppercase tracking-wider block">
                                Custom Day Notes / Tutor Requests:
                              </label>
                              <input
                                type="text"
                                value={dayUserNotes[dayKey] || ''}
                                onChange={(e) =>
                                  setDayUserNotes({ ...dayUserNotes, [dayKey]: e.target.value })
                                }
                                placeholder={`Add questions or formula focus for ${item.day}...`}
                                className="w-full bg-[#0B100C] border border-[#233527] focus:border-[#8BA888] rounded-xl px-3 py-2 text-xs text-[#E8EAE8] placeholder-[#556357] focus:outline-none"
                              />
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

            {/* UNFOLDED FLASHCARDS DROPDOWN PANEL */}
            <AnimatePresence>
              {expandedFlashcardsDropdown && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -10 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -10 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden rounded-3xl bg-[#0F1410] border border-[#2B472F] p-5 sm:p-6 space-y-4 shadow-2xl relative"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#233F27] pb-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <Layers className="w-5 h-5 text-[#4ADE80]" />
                        <h3 className="text-base font-extrabold text-[#E8EAE8]">
                          Piled Flashcard Decks & Sub-Modules
                        </h3>
                      </div>
                      <p className="text-xs text-[#A8AAA8]">
                        Select a specific sub-deck below to focus on target concepts or launch the complete stack.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedFlashcardSubset(null);
                          setSelectedSubDeckTitle('');
                          setActiveTab('flashcards');
                        }}
                        className="px-4 py-2 rounded-xl bg-[#1D3A22] hover:bg-[#284E2E] text-[#4ADE80] border border-[#325E38] text-xs font-extrabold transition-all shadow-md flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Launch All Flashcards ({flashcards.length})</span>
                      </button>
                    </div>
                  </div>

                  {/* Stacked Sub-Decks Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {flashcardSubDecks.map((sub, idx) => {
                      const isPreviewing = previewSubDeckId === sub.id;

                      return (
                        <div
                          key={sub.id}
                          className="relative group rounded-2xl bg-[#162217] border border-[#2A472E] hover:border-[#4ADE80] transition-all p-4 space-y-3 shadow-md flex flex-col justify-between"
                        >
                          {/* Visual Card Stack Layer Effect */}
                          <div className="absolute -bottom-1 -right-1 left-3 h-2 rounded-b-2xl bg-[#0D180F] border border-[#1E3622] pointer-events-none -z-10" />
                          <div className="absolute -bottom-2 -right-2 left-5 h-2 rounded-b-2xl bg-[#0A120B] border border-[#182C1B] pointer-events-none -z-20" />

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#203D23] text-[#4ADE80] text-[11px] font-black border border-[#346139]">
                                {sub.badge}
                              </span>
                              <span className="text-[10px] text-[#8BA888] font-mono">
                                Sub-Deck #{idx + 1}
                              </span>
                            </div>

                            <h4 className="text-sm font-extrabold text-[#E8EAE8] group-hover:text-[#4ADE80] transition-colors leading-tight">
                              {sub.title}
                            </h4>
                            <p className="text-xs text-[#A8AAA8] leading-relaxed">
                              {sub.description}
                            </p>
                          </div>

                          {/* Action Buttons & Card Prompt Preview Toggle */}
                          <div className="space-y-2 pt-2 border-t border-[#233F27]">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setSelectedFlashcardSubset(sub.cards);
                                  setSelectedSubDeckTitle(sub.title);
                                  setActiveTab('flashcards');
                                }}
                                className="flex-1 py-2 rounded-xl bg-[#1D3A22] hover:bg-[#284E2E] text-[#4ADE80] text-xs font-bold border border-[#325E38] transition-all flex items-center justify-center gap-1.5 shadow"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Practice Sub-Deck</span>
                              </button>

                              <button
                                onClick={() =>
                                  setPreviewSubDeckId((prev) => (prev === sub.id ? null : sub.id))
                                }
                                className="px-3 py-2 rounded-xl bg-[#121A13] hover:bg-[#1A281B] text-[#A8AAA8] hover:text-[#E8EAE8] text-xs font-medium border border-[#253D27] transition-all flex items-center gap-1"
                                title="Unfold cards in this deck"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#8BA888]" />
                                <span>{isPreviewing ? 'Hide Cards' : 'Preview Cards'}</span>
                              </button>
                            </div>

                            {/* Unfolded Flashcard Questions List */}
                            <AnimatePresence>
                              {isPreviewing && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden pt-2 space-y-1.5"
                                >
                                  <div className="text-[10px] font-black text-[#8BA888] uppercase tracking-wider mb-1">
                                    Card Prompts in {sub.title}:
                                  </div>
                                  {sub.cards.map((c, ci) => (
                                    <div
                                      key={c.id || ci}
                                      className="p-2.5 rounded-xl bg-[#0D140E] border border-[#233B26] text-xs space-y-1"
                                    >
                                      <div className="font-bold text-[#E8EAE8] flex items-start gap-1.5">
                                        <span className="text-[#4ADE80] font-mono shrink-0">#{ci + 1}.</span>
                                        <span className="line-clamp-2">{c.question}</span>
                                      </div>
                                      {c.explanation && (
                                        <div className="text-[11px] text-[#8BA888] line-clamp-1 italic">
                                          Key focus: {c.explanation}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* UNFOLDED QUIZZES DROPDOWN PANEL */}
            <AnimatePresence>
              {expandedQuizzesDropdown && (
                <motion.div
                  initial={{ opacity: 0, height: 0, y: -10 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -10 }}
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                  className="overflow-hidden rounded-3xl bg-[#0F111E] border border-[#2A3463] p-5 sm:p-6 space-y-4 shadow-2xl relative"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#232C52] pb-4">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <HelpCircle className="w-5 h-5 text-[#8DA2FF]" />
                        <h3 className="text-base font-extrabold text-[#E8EAE8]">
                          Labeled Quiz Sub-Modules & Mock Tests
                        </h3>
                      </div>
                      <p className="text-xs text-[#A8AAA8]">
                        Select a specific quiz module below or start the complete timed exam.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedQuizSubset(null);
                          setSelectedSubDeckTitle('');
                          setActiveTab('quiz');
                        }}
                        className="px-4 py-2 rounded-xl bg-[#1C244A] hover:bg-[#28346B] text-[#8DA2FF] border border-[#32407D] text-xs font-extrabold transition-all shadow-md flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Take Complete Quiz ({quizzes.length})</span>
                      </button>
                    </div>
                  </div>

                  {/* Quiz Sub-Modules Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {quizSubModules.map((mod, idx) => {
                      const isPreviewing = previewQuizModuleId === mod.id;

                      return (
                        <div
                          key={mod.id}
                          className="relative group rounded-2xl bg-[#151B38] border border-[#28356B] hover:border-[#8DA2FF] transition-all p-4 space-y-3 shadow-md flex flex-col justify-between"
                        >
                          {/* Visual Stacked Accent Layer */}
                          <div className="absolute -bottom-1 -right-1 left-3 h-2 rounded-b-2xl bg-[#0E122B] border border-[#1E2852] pointer-events-none -z-10" />
                          <div className="absolute -bottom-2 -right-2 left-5 h-2 rounded-b-2xl bg-[#0A0D21] border border-[#171E40] pointer-events-none -z-20" />

                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#1C244A] text-[#8DA2FF] text-[11px] font-black border border-[#32407D]">
                                {mod.badge}
                              </span>
                              <span className="text-[10px] text-[#8DA2FF] font-mono">
                                Quiz Module #{idx + 1}
                              </span>
                            </div>

                            <h4 className="text-sm font-extrabold text-[#E8EAE8] group-hover:text-[#8DA2FF] transition-colors leading-tight">
                              {mod.title}
                            </h4>
                            <p className="text-xs text-[#A8AAA8] leading-relaxed">
                              {mod.description}
                            </p>
                          </div>

                          {/* Actions & Question Preview Toggle */}
                          <div className="space-y-2 pt-2 border-t border-[#232C52]">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setSelectedQuizSubset(mod.questions);
                                  setSelectedSubDeckTitle(mod.title);
                                  setActiveTab('quiz');
                                }}
                                className="flex-1 py-2 rounded-xl bg-[#1C244A] hover:bg-[#28346B] text-[#8DA2FF] text-xs font-bold border border-[#32407D] transition-all flex items-center justify-center gap-1.5 shadow"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Start Quiz Module</span>
                              </button>

                              <button
                                onClick={() =>
                                  setPreviewQuizModuleId((prev) => (prev === mod.id ? null : mod.id))
                                }
                                className="px-3 py-2 rounded-xl bg-[#12162B] hover:bg-[#1A2142] text-[#A8AAA8] hover:text-[#E8EAE8] text-xs font-medium border border-[#252E57] transition-all flex items-center gap-1"
                                title="Unfold question list"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#8DA2FF]" />
                                <span>{isPreviewing ? 'Hide Questions' : 'Preview Questions'}</span>
                              </button>
                            </div>

                            {/* Unfolded Quiz Questions List */}
                            <AnimatePresence>
                              {isPreviewing && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.2 }}
                                  className="overflow-hidden pt-2 space-y-1.5"
                                >
                                  <div className="text-[10px] font-black text-[#8DA2FF] uppercase tracking-wider mb-1">
                                    Questions in {mod.title}:
                                  </div>
                                  {mod.questions.map((q, qi) => (
                                    <div
                                      key={q.id || qi}
                                      className="p-2.5 rounded-xl bg-[#0E1329] border border-[#232D57] text-xs space-y-1"
                                    >
                                      <div className="font-bold text-[#E8EAE8] flex items-start gap-1.5">
                                        <span className="text-[#8DA2FF] font-mono shrink-0">Q{qi + 1}.</span>
                                        <span className="line-clamp-2">{q.prompt}</span>
                                      </div>
                                      {q.hint && (
                                        <div className="text-[11px] text-[#A8AAA8] line-clamp-1 italic">
                                          Hint: {q.hint}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>



          {/* Pop-Down Dropdown 2: Equation & Formula Sheet */}
          {summary?.formulaSheet && summary.formulaSheet.length > 0 && (
            <div id="formula-sheet-section" className="rounded-3xl bg-[#181410] border border-[#3E2F20] overflow-hidden shadow-2xl transition-all">
              <button
                onClick={() => setIsFormulaDropdownOpen((prev) => !prev)}
                className="w-full p-5 sm:p-6 flex items-center justify-between gap-3 text-left hover:bg-[#211B14] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#332316] text-[#F5C896] border border-[#523924] flex items-center justify-center shrink-0">
                    <Calculator className="w-5 h-5 text-[#F5C896]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#E8EAE8]">Equation & Formula Sheet</h3>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#332316] text-[#F5C896] text-[10px] font-black border border-[#523924]">
                        {summary.formulaSheet.length} Formulas
                      </span>
                    </div>
                    <p className="text-xs text-[#A8AAA8] mt-0.5">
                      {isFormulaDropdownOpen ? 'Click to fold up equations' : 'Click to unfold LaTeX math & physics formula sheet'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-[#F5C896] font-bold hidden sm:inline">
                    {isFormulaDropdownOpen ? 'Fold Up' : 'Unfold'}
                  </span>
                  <div className="p-2 rounded-xl bg-[#281C12] border border-[#422D1B] text-[#F5C896]">
                    {isFormulaDropdownOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>
              </button>

              <AnimatePresence>
                {isFormulaDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-6 sm:p-8 pt-0 border-t border-[#3E2F20] space-y-4"
                  >
                    <div className="grid sm:grid-cols-2 gap-3 pt-4">
                      {summary.formulaSheet.map((f, idx) => (
                        <div key={idx} className="p-4 rounded-2xl bg-[#0D0F0D] border border-[#2B302B] text-xs space-y-1.5 shadow-sm">
                          <MathCodeRenderer mathFormula={f.formula} />
                          <p className="text-[#A8AAA8] text-[11px] text-center">{f.explanation}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Code Snippets Section if present */}
          {summary?.codeSnippets && summary.codeSnippets.length > 0 && (
            <div id="code-snippets-section" className="p-6 sm:p-8 rounded-3xl bg-[#12182B] border border-[#28375C] space-y-4 shadow-2xl">
              <h3 className="text-xs font-black text-[#8DA2FF] uppercase tracking-wider flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-[#8DA2FF]" /> Code Patterns & Algorithmic Logic
              </h3>
              <div className="space-y-3">
                {summary.codeSnippets.map((cs, idx) => (
                  <div key={idx} className="space-y-1">
                    <MathCodeRenderer codeSnippet={cs.code} codeLanguage={cs.language} />
                    <p className="text-[#A8AAA8] text-xs px-2">{cs.explanation}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
