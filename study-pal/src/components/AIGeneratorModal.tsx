import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TopicCategory, StudyDeck, Flashcard, QuizQuestion, StudySummary, UserPlan } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { Sparkles, FileText, BookOpen, Layers, X, Loader2, AlertTriangle, GraduationCap, Zap, ChevronLeft, Trash2, CheckCircle2, ChevronDown, Check, Tag } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onDeckCreated: (
    newDeck: StudyDeck,
    cards: Flashcard[],
    quizzes: QuizQuestion[],
    summary?: StudySummary
  ) => void;
  userPlan: UserPlan;
  onOpenUpgradeModal: () => void;
  onIncrementGeneratorUsage: () => void;
  initialTopic?: string;
}

export const AIGeneratorModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onDeckCreated,
  userPlan,
  onOpenUpgradeModal,
  onIncrementGeneratorUsage,
  initialTopic,
}) => {
  const { currentLanguage, t } = useLanguage();
  const [className, setClassName] = useState('');
  const [topic, setTopic] = useState(initialTopic || '');
  const [category, setCategory] = useState<TopicCategory>('Mathematics');
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [isCardCountOpen, setIsCardCountOpen] = useState(false);
  const [isQuizCountOpen, setIsQuizCountOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const cardCountRef = useRef<HTMLDivElement>(null);
  const quizCountRef = useRef<HTMLDivElement>(null);
  const [notesText, setNotesText] = useState('');
  const [generateSummary, setGenerateSummary] = useState(false);
  const [generateCards, setGenerateCards] = useState(true);
  const [generateQuiz, setGenerateQuiz] = useState(true);
  const [cardCount, setCardCount] = useState(10);
  const [quizCount, setQuizCount] = useState(5);
  const [isLoading, setIsLoading] = useState(false);
  const [statusStep, setStatusStep] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCategoryDropdownOpen(false);
      }
      if (cardCountRef.current && !cardCountRef.current.contains(event.target as Node)) {
        setIsCardCountOpen(false);
      }
      if (quizCountRef.current && !quizCountRef.current.contains(event.target as Node)) {
        setIsQuizCountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const categoryDetails: Record<TopicCategory, { icon: string; label: string; desc: string; bg: string }> = {
    'Mathematics': {
      icon: '📐',
      label: 'Mathematics',
      desc: 'Calculus, Algebra, Geometry, Statistics',
      bg: 'bg-[#1C2C1C]',
    },
    'Computer Science & Coding': {
      icon: '💻',
      label: 'Computer Science & Coding',
      desc: 'Algorithms, Data Structures, Web Dev, AI',
      bg: 'bg-[#1F2432]',
    },
    'Sciences': {
      icon: '🧪',
      label: 'Sciences',
      desc: 'Physics, Chemistry, Biology, Astronomy',
      bg: 'bg-[#2C241A]',
    },
    'Humanities & History': {
      icon: '🏛️',
      label: 'Humanities & History',
      desc: 'World History, Literature, Philosophy, Art',
      bg: 'bg-[#32241F]',
    },
    'Languages': {
      icon: '🗣️',
      label: 'Languages',
      desc: 'Grammar, Vocabulary, Linguistics, Foreign Languages',
      bg: 'bg-[#1C2C28]',
    },
    'Medicine & Bio': {
      icon: '🩺',
      label: 'Medicine & Bio',
      desc: 'Anatomy, Physiology, Pharmacology, Genetics',
      bg: 'bg-[#321F28]',
    },
    'Law & Business': {
      icon: '⚖️',
      label: 'Law & Business',
      desc: 'Economics, Corporate Law, Finance, Marketing',
      bg: 'bg-[#322E1F]',
    },
    'Custom': {
      icon: '🎨',
      label: 'Custom Subject',
      desc: 'General knowledge, hobbies, or specialized topics',
      bg: 'bg-[#2D1F32]',
    },
  };

  React.useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic, isOpen]);

  if (!isOpen) return null;

  const isFreeLimitReached =
    userPlan.tier === 'free' &&
    userPlan.generatorsUsedThisMonth >= userPlan.maxFreeGenerationsPerMonth;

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

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!topic.trim()) {
      setErrorMessage('Please provide a subject or topic name.');
      return;
    }

    if (!generateSummary && !generateCards && !generateQuiz) {
      setErrorMessage('Please select at least one AI output format (Summary, Flashcards, or Quiz).');
      return;
    }

    if (isFreeLimitReached) {
      onOpenUpgradeModal();
      return;
    }

    setIsLoading(true);
    setStatusStep('Synthesizing study set with Gemini AI...');

    try {
      const deckId = `deck-${Date.now()}`;
      let newSummary: StudySummary | undefined;
      let newFlashcards: Flashcard[] = [];
      let newQuizzes: QuizQuestion[] = [];

      // Run requests in parallel for maximum speed
      const [sumResult, cardsResult, quizResult] = await Promise.allSettled([
        generateSummary
          ? fetch('/api/generate/summary', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ className, topic, notes: notesText, category, language: currentLanguage }),
            }).then((res) => (res.ok ? res.json() : null))
          : Promise.resolve(null),

        generateCards
          ? fetch('/api/generate/flashcards', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                className,
                topic,
                notes: notesText,
                count: cardCount,
                category,
                language: currentLanguage,
              }),
            }).then((res) => (res.ok ? res.json() : []))
          : Promise.resolve([]),

        generateQuiz
          ? fetch('/api/generate/quiz', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                className,
                topic,
                notes: notesText,
                count: quizCount,
                category,
                language: currentLanguage,
              }),
            }).then((res) => (res.ok ? res.json() : []))
          : Promise.resolve([]),
      ]);

      // 1. Process Summary
      if (generateSummary) {
        const sumData = sumResult.status === 'fulfilled' ? sumResult.value : null;
        if (sumData) {
          newSummary = {
            id: `sum-${Date.now()}`,
            deckId,
            title: sumData.title || `Study Guide: ${topic}`,
            summaryMarkdown: sumData.summaryMarkdown || `### Key Concepts for ${topic}\n\nStudy and review notes for ${className || topic}.`,
            keyConcepts: sumData.keyConcepts || [
              { title: `Overview of ${topic}`, detail: `Core principles and applications of ${topic}.` }
            ],
            formulaSheet: sumData.formulaSheet || [],
            codeSnippets: sumData.codeSnippets || [],
          };
        } else {
          // Client Fallback Summary
          newSummary = {
            id: `sum-${Date.now()}`,
            deckId,
            title: `Study Guide: ${className ? `${className} - ${topic}` : topic}`,
            summaryMarkdown: `### Key Principles for ${topic}\n\n${
              notesText
                ? `**Notes Summary**: ${notesText.slice(0, 300)}...`
                : `Comprehensive breakdown of ${topic} covering core definitions, problem-solving methods, and active recall strategy.`
            }`,
            keyConcepts: [
              {
                title: `Foundations of ${topic}`,
                detail: notesText ? `Based on provided notes: "${notesText.slice(0, 100)}..."` : `Master baseline terms and core principles of ${topic}.`,
              },
              {
                title: 'Problem Decomposition',
                detail: 'Break complex problems into parameters, key formulas or logic steps, and edge cases.',
              },
            ],
            formulaSheet: category === 'Mathematics' || category === 'Sciences' ? [
              { formula: 'f(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}', explanation: 'Fundamental rate of change / derivative' }
            ] : [],
            codeSnippets: category === 'Computer Science & Coding' ? [
              { code: `# Core algorithm for ${topic}\ndef solve(data):\n    return [item for item in data if item]`, language: 'python', explanation: 'Data filtering and iteration pattern' }
            ] : [],
          };
        }
      }

      // 2. Process Flashcards
      if (generateCards) {
        const rawCardsData = cardsResult.status === 'fulfilled' ? cardsResult.value : [];
        const normalizedCards = Array.isArray(rawCardsData)
          ? rawCardsData
          : (rawCardsData?.flashcards || rawCardsData?.cards || rawCardsData?.items || []);

        if (normalizedCards.length > 0) {
          newFlashcards = normalizedCards.map((c: any, i: number) => ({
            id: `fc-${Date.now()}-${i}`,
            deckId,
            question: c.question || `Concept Question #${i + 1}`,
            answer: c.answer || `Key answer explanation for ${topic}`,
            explanation: c.explanation || '',
            difficulty: c.difficulty || 'medium',
            masteryLevel: 50,
            mathFormula: c.mathFormula,
            codeSnippet: c.codeSnippet,
            codeLanguage: c.codeLanguage,
          }));
        }

        // Fill up to target cardCount if needed
        const lines = notesText ? notesText.split('\n').filter((l) => l.trim().length > 8) : [];
        const questionStems = [
          `What is the core definition of ${topic}?`,
          `How do you apply key principles in ${topic}?`,
          `What is a crucial rule or step when solving ${topic} problems?`,
          `What edge case or common pitfall should you watch out for in ${topic}?`,
          `How does ${topic} relate to broader concepts in ${className || 'this course'}?`,
          `What key formula, law, or property is essential for ${topic}?`,
          `How do you verify your answer or solution when analyzing ${topic}?`,
          `What is a practical real-world application of ${topic}?`,
          `What mistake do students most frequently make in ${topic}?`,
          `How would you summarize the primary takeaway for ${topic}?`,
        ];

        while (newFlashcards.length < cardCount) {
          const idx = newFlashcards.length;
          const lineVal = lines[idx % lines.length];
          newFlashcards.push({
            id: `fc-${Date.now()}-${idx}`,
            deckId,
            question: questionStems[idx % questionStems.length],
            answer: lineVal
              ? lineVal.trim()
              : `Key principle #${idx + 1} for ${topic}: Deconstruct into core components and verify assumptions step-by-step.`,
            explanation: `Active recall forces your brain to retrieve knowledge for long-term retention.`,
            difficulty: idx === 0 ? 'easy' : idx < 3 ? 'medium' : 'hard',
            masteryLevel: 50,
            mathFormula: (category === 'Mathematics' || category === 'Sciences') && idx === 1
              ? 'f(x) = \\int_{a}^{b} g(x) dx'
              : undefined,
            codeSnippet: (category === 'Computer Science & Coding') && idx === 1
              ? `def process_${topic.toLowerCase().replace(/[^a-z0-9]/g, '_')}(data):\n    return [x for x in data if x is not None]`
              : undefined,
            codeLanguage: category === 'Computer Science & Coding' ? 'python' : undefined,
          });
        }
      }

      // 3. Process Quizzes
      if (generateQuiz) {
        const rawQuizData = quizResult.status === 'fulfilled' ? quizResult.value : [];
        const normalizedQuiz = Array.isArray(rawQuizData)
          ? rawQuizData
          : (rawQuizData?.questions || rawQuizData?.quiz || rawQuizData?.quizzes || rawQuizData?.items || []);

        if (normalizedQuiz.length > 0) {
          newQuizzes = normalizedQuiz.map((q: any, i: number) => {
            const rawOpts = Array.isArray(q.options) ? q.options : [];
            let correctId = 'opt-1';

            const sanitizedOptions = rawOpts.map((opt: any, oIdx: number) => {
              const optId = opt.id || `opt-${oIdx + 1}`;
              const isCorrect = Boolean(opt.isCorrect);
              if (isCorrect) correctId = optId;
              return {
                id: optId,
                text: opt.text || `Option ${oIdx + 1}`,
                isCorrect,
              };
            });

            if (sanitizedOptions.length === 0) {
              sanitizedOptions.push(
                { id: 'opt-1', text: 'Correct conceptual answer', isCorrect: true },
                { id: 'opt-2', text: 'Incorrect distractor A', isCorrect: false },
                { id: 'opt-3', text: 'Incorrect distractor B', isCorrect: false },
                { id: 'opt-4', text: 'Incorrect distractor C', isCorrect: false }
              );
              correctId = 'opt-1';
            }

            return {
              id: `qz-${Date.now()}-${i}`,
              deckId,
              type: q.type || 'multiple_choice',
              prompt: q.prompt || `Question regarding ${topic}`,
              options: sanitizedOptions,
              correctAnswerId: correctId,
              explanation: q.explanation || '',
              hint: q.hint || '',
              mathLatex: q.mathLatex,
              codeBlock: q.codeBlock,
              codeLanguage: q.codeLanguage,
            };
          });
        }

        // Fill up to target quizCount if needed
        while (newQuizzes.length < quizCount) {
          const qIdx = newQuizzes.length;
          newQuizzes.push({
            id: `qz-${Date.now()}-${qIdx}`,
            deckId,
            type: 'multiple_choice',
            prompt: qIdx === 0
              ? `Which of the following best describes the primary goal of ${topic}?`
              : `What is the most effective approach when solving problems in ${topic}?`,
            options: [
              { id: 'opt-1', text: `Apply systematic step-by-step active recall and verify edge cases`, isCorrect: true },
              { id: 'opt-2', text: `Passively re-read notes right before exam time`, isCorrect: false },
              { id: 'opt-3', text: `Memorize answers without understanding underlying derivations`, isCorrect: false },
              { id: 'opt-4', text: `Skip practice problems and rely purely on guessing`, isCorrect: false },
            ],
            correctAnswerId: 'opt-1',
            explanation: `Active recall and systematic problem decomposition yield deep conceptual mastery.`,
            hint: `Focus on active learning and step-by-step verification.`,
          });
        }
      }

      const displayTitle = className ? `${className}: ${topic}` : topic;

      const newDeck: StudyDeck = {
        id: deckId,
        title: displayTitle,
        topic,
        category,
        description: notesText
          ? notesText.slice(0, 120) + '...'
          : `AI Study Deck for ${displayTitle}`,
        createdAt: new Date().toISOString(),
        lastStudiedAt: new Date().toISOString(),
        flashcardCount: newFlashcards.length,
        quizCount: newQuizzes.length,
        masteryProgress: 0,
        tags: [category.split(' ')[0], className || 'AI Generated'],
        isOfflineSaved: true,
        syncedAt: new Date().toISOString(),
        isCustomGenerated: true,
      };

      onIncrementGeneratorUsage();
      onDeckCreated(newDeck, newFlashcards, newQuizzes, newSummary);
      onClose();
    } catch (err: any) {
      console.error('Generation error:', err);
      setErrorMessage('An unexpected error occurred during generation. Please try again.');
    } finally {
      setIsLoading(false);
      setStatusStep('');
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="fixed inset-0 z-50 bg-[#070907]/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 15 }}
          transition={{ type: 'spring', damping: 25, stiffness: 320 }}
          className="w-full max-w-xl max-h-[90vh] bg-gradient-to-br from-[#1B231B] via-[#141814] to-[#221C26] border border-[#3E4A3E]/80 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4 relative my-auto overflow-y-auto custom-scrollbar"
        >
          {/* Ambient Glow Orbs */}
          <div className="absolute -top-20 -left-20 w-56 h-56 bg-[#8BA888]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -right-20 w-56 h-56 bg-[#C0A080]/15 rounded-full blur-3xl pointer-events-none" />

          {/* Header Bar */}
          <div className="flex items-center justify-between pb-1 relative z-20">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="px-3 py-1.5 rounded-xl text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#232823] border border-transparent hover:border-[#2D322D] transition-all cursor-pointer flex items-center gap-1 text-xs font-semibold"
              title="Back"
            >
              <ChevronLeft className="w-4 h-4 pointer-events-none" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#232823] to-[#2D382D] border border-[#3E4A3E] text-[11px] font-bold text-[#8BA888] shadow-sm">
              <Sparkles className="w-3.5 h-3.5 fill-[#8BA888] animate-pulse" />
              <span>AI Knowledge Synthesizer</span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="p-1.5 rounded-xl text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#232823] border border-transparent hover:border-[#2D322D] transition-all cursor-pointer"
              title="Close"
              aria-label="Close"
            >
              <X className="w-4 h-4 pointer-events-none" />
            </button>
          </div>

          {/* Error Message Banner */}
          {errorMessage && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3.5 rounded-2xl bg-[#38332D] border border-[#C0A080]/40 text-xs text-[#C0A080] flex items-center gap-2 relative z-10 shadow-md"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-[#C0A080]" />
              <span>{errorMessage}</span>
            </motion.div>
          )}

          {/* Free Tier Usage Banner */}
          {userPlan.tier === 'free' && (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-[#1C2C1C] to-[#172417] border border-[#4A7246]/60 text-xs text-[#E8EAE8] flex items-center justify-between relative z-10 shadow-sm">
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#8BA888] animate-ping" />
                Free Generations Remaining:{' '}
                <strong className="text-[#8BA888] font-extrabold">{userPlan.maxFreeGenerationsPerMonth - userPlan.generatorsUsedThisMonth}</strong>
              </span>
              <button
                type="button"
                onClick={onOpenUpgradeModal}
                className="text-[#C0A080] font-bold hover:underline flex items-center gap-1 text-[11px]"
              >
                <span>Upgrade to Pro</span>
                <span>→</span>
              </button>
            </div>
          )}

          <form onSubmit={handleGenerate} className="space-y-4 text-xs relative z-10">
            {/* Input Group 1: Class Name & Subject Topic */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Class / Course Name Input */}
              <div className="space-y-1.5">
                <label className="font-semibold text-[#A8AAA8] flex items-center gap-1.5 text-[11px]">
                  <GraduationCap className="w-3.5 h-3.5 text-[#8BA888]" />
                  <span>Course / Class Name</span>
                  <span className="text-[10px] text-[#A8AAA8]/50 font-normal ml-auto">(Optional)</span>
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    placeholder="e.g. CS 101, Bio 20"
                    className="w-full bg-[#0D100D]/90 border border-[#2D352D] rounded-2xl px-3.5 py-2.5 text-[#E8EAE8] placeholder-[#5C605C] focus:outline-none focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 hover:border-[#3E4A3E] transition-all shadow-inner text-xs"
                  />
                  <div className="absolute inset-0 rounded-2xl pointer-events-none border border-transparent group-focus-within:border-[#8BA888]/50 transition-colors" />
                </div>
              </div>

              {/* Subject / Topic Title */}
              <div className="space-y-1.5">
                <label className="font-semibold text-[#A8AAA8] flex items-center gap-1.5 text-[11px]">
                  <Sparkles className="w-3.5 h-3.5 text-[#C0A080]" />
                  <span>Subject / Topic</span>
                  <span className="text-[#C0A080] font-bold ml-auto">* Required</span>
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    required
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Photosynthesis, Binary Trees"
                    className="w-full bg-[#0D100D]/90 border border-[#2D352D] rounded-2xl px-3.5 py-2.5 text-[#E8EAE8] placeholder-[#5C605C] focus:outline-none focus:border-[#C0A080] focus:ring-2 focus:ring-[#C0A080]/20 hover:border-[#3E4A3E] transition-all shadow-inner text-xs font-medium"
                  />
                  <div className="absolute inset-0 rounded-2xl pointer-events-none border border-transparent group-focus-within:border-[#C0A080]/50 transition-colors" />
                </div>
              </div>
            </div>

            {/* Custom Interactive Subject Category Selector */}
            <div className="space-y-1.5 relative" ref={dropdownRef}>
              <label className="font-semibold text-[#A8AAA8] text-[11px] flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#8BA888]" />
                  <span>Subject Category</span>
                </span>
                <span className="text-[10px] text-[#8BA888] font-mono bg-[#1A261A] px-2 py-0.5 rounded-full border border-[#3E4A3E]">
                  {categoryDetails[category]?.label || category}
                </span>
              </label>

              {/* Category Trigger Button */}
              <button
                type="button"
                onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                className="w-full bg-[#0D100D]/90 hover:bg-[#151915] border border-[#2D352D] hover:border-[#3E4A3E] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-left transition-all cursor-pointer shadow-inner group"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className={`w-8 h-8 rounded-xl ${categoryDetails[category]?.bg || 'bg-[#1C2C1C]'} border border-white/10 flex items-center justify-center text-base shrink-0 shadow-sm group-hover:scale-105 transition-transform`}>
                    {categoryDetails[category]?.icon || '📚'}
                  </div>
                  <div className="truncate">
                    <div className="text-xs font-bold text-[#E8EAE8] flex items-center gap-1.5">
                      <span>{categoryDetails[category]?.label || category}</span>
                    </div>
                    <div className="text-[10px] text-[#A8AAA8] truncate">
                      {categoryDetails[category]?.desc}
                    </div>
                  </div>
                </div>
                <ChevronDown className={`w-4 h-4 text-[#A8AAA8] transition-transform duration-300 shrink-0 ml-2 ${isCategoryDropdownOpen ? 'rotate-180 text-[#8BA888]' : ''}`} />
              </button>

              {/* Custom Animated Category Menu Popover */}
              <AnimatePresence>
                {isCategoryDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 4, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute left-0 right-0 top-full z-50 bg-[#121612]/95 backdrop-blur-xl border border-[#3E4A3E] rounded-2xl shadow-2xl shadow-black/90 p-2 space-y-1 my-1 max-h-64 overflow-y-auto custom-scrollbar"
                  >
                    <div className="px-2 py-1 text-[10px] font-bold text-[#8BA888] tracking-wider uppercase border-b border-[#232A23] mb-1 flex items-center justify-between">
                      <span>Select Knowledge Field</span>
                      <span className="text-[#A8AAA8]/60 text-[9px]">8 Categories</span>
                    </div>

                    {categoriesList.map((cat) => {
                      const detail = categoryDetails[cat];
                      const isSelected = category === cat;

                      return (
                        <motion.button
                          key={cat}
                          type="button"
                          whileHover={{ x: 2, backgroundColor: 'rgba(139, 168, 136, 0.12)' }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setCategory(cat);
                            setIsCategoryDropdownOpen(false);
                          }}
                          className={`w-full p-2.5 rounded-xl flex items-center justify-between text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-r from-[#1C2C1C] to-[#233523] border border-[#8BA888]/50 text-[#E8EAE8] shadow-md'
                              : 'text-[#A8AAA8] hover:text-[#E8EAE8] border border-transparent'
                          }`}
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <span className="text-lg shrink-0">{detail?.icon || '📚'}</span>
                            <div className="truncate">
                              <div className={`text-xs font-bold ${isSelected ? 'text-[#8BA888]' : 'text-[#E8EAE8]'}`}>
                                {detail?.label || cat}
                              </div>
                              <div className="text-[10px] text-[#A8AAA8]/70 truncate">
                                {detail?.desc}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-[#8BA888]/20 border border-[#8BA888] flex items-center justify-center shrink-0 ml-2">
                              <Check className="w-3.5 h-3.5 text-[#8BA888]" />
                            </div>
                          )}
                        </motion.button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Enhanced Raw Text Notes Input Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-[#A8AAA8] flex items-center gap-1.5 text-[11px]">
                  <FileText className="w-3.5 h-3.5 text-[#8DA2FF]" />
                  <span>Class Notes, Formulas, or Code</span>
                </label>
                <div className="flex items-center gap-2 text-[10px]">
                  {notesText.length > 0 && (
                    <span className="text-[#8BA888] font-mono bg-[#1A261A] px-2 py-0.5 rounded-full border border-[#3E4A3E]">
                      {notesText.length} chars
                    </span>
                  )}
                  {notesText.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setNotesText('')}
                      className="text-[#A8AAA8] hover:text-[#FF8A8A] flex items-center gap-0.5 transition-colors cursor-pointer"
                      title="Clear Notes"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="relative group rounded-2xl bg-gradient-to-b from-[#121612] to-[#0B0D0B] border border-[#2D352D] focus-within:border-[#8DA2FF] focus-within:ring-2 focus-within:ring-[#8DA2FF]/20 transition-all overflow-hidden shadow-inner">
                {/* Visual editor header tab */}
                <div className="px-3.5 py-1.5 bg-[#171C17] border-b border-[#252C25] flex items-center justify-between text-[10px] text-[#A8AAA8]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#FF5F56]/80" />
                    <span className="w-2 h-2 rounded-full bg-[#FFBD2E]/80" />
                    <span className="w-2 h-2 rounded-full bg-[#27C93F]/80" />
                    <span className="ml-1 font-mono text-[10px] text-[#8DA2FF]">Source Material Parser</span>
                  </div>
                  <span className="text-[#5C605C] font-mono">Markdown / Plain Text</span>
                </div>

                <textarea
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                  rows={4}
                  placeholder="Paste lecture notes, textbook summaries, formulas, or code here. Gemini AI will synthesize active recall flashcards & quiz questions directly from your materials..."
                  className="w-full bg-transparent p-3.5 text-[#E8EAE8] placeholder-[#4C504C] focus:outline-none font-mono text-xs leading-relaxed custom-scrollbar border-0 resize-y min-h-[95px]"
                />
              </div>
            </div>

            {/* Counts Configuration Grid */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              {/* Flashcard Count Custom Dropdown */}
              <div className="space-y-1.5">
                <label className="font-semibold text-[#A8AAA8] block text-[11px] flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#C0A080]" />
                  <span>Flashcard Count</span>
                </label>
                <div className="relative" ref={cardCountRef}>
                  <button
                    type="button"
                    onClick={() => setIsCardCountOpen(!isCardCountOpen)}
                    className="w-full bg-[#0D100D]/90 hover:bg-[#161916] border border-[#2D352D] hover:border-[#3E4A3E] focus:border-[#C0A080] focus:ring-2 focus:ring-[#C0A080]/20 text-xs font-semibold text-[#E8EAE8] rounded-xl px-3.5 py-2 flex items-center justify-between transition-all cursor-pointer shadow-sm"
                  >
                    <span>{cardCount} Flashcards</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-[#A8AAA8] transition-transform duration-200 ${isCardCountOpen ? 'rotate-180 text-[#C0A080]' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isCardCountOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 4, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto bg-[#121612]/95 backdrop-blur-xl border border-[#3E4A3E] rounded-2xl shadow-2xl p-1.5 space-y-1 custom-scrollbar"
                      >
                        {[5, 10, 15, 20, 25, 30, 40, 50, 60, 80].map((num) => {
                          const isSelected = cardCount === num;
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() => {
                                setCardCount(num);
                                setIsCardCountOpen(false);
                              }}
                              className={`w-full px-3 py-1.5 rounded-xl text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-[#2C241A] border border-[#C0A080]/40 text-[#E8EAE8] font-bold shadow'
                                  : 'text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#1A201A]'
                              }`}
                            >
                              <span>{num} Flashcards</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#C0A080]" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Quiz Count Custom Dropdown */}
              <div className="space-y-1.5">
                <label className="font-semibold text-[#A8AAA8] block text-[11px] flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-[#8DA2FF]" />
                  <span>Quiz Count</span>
                </label>
                <div className="relative" ref={quizCountRef}>
                  <button
                    type="button"
                    onClick={() => setIsQuizCountOpen(!isQuizCountOpen)}
                    className="w-full bg-[#0D100D]/90 hover:bg-[#161916] border border-[#2D352D] hover:border-[#3E4A3E] focus:border-[#8DA2FF] focus:ring-2 focus:ring-[#8DA2FF]/20 text-xs font-semibold text-[#E8EAE8] rounded-xl px-3.5 py-2 flex items-center justify-between transition-all cursor-pointer shadow-sm"
                  >
                    <span>{quizCount} Questions</span>
                    <ChevronDown className={`w-3.5 h-3.5 text-[#A8AAA8] transition-transform duration-200 ${isQuizCountOpen ? 'rotate-180 text-[#8DA2FF]' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isQuizCountOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 4, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: 'easeOut' }}
                        className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto bg-[#121612]/95 backdrop-blur-xl border border-[#3E4A3E] rounded-2xl shadow-2xl p-1.5 space-y-1 custom-scrollbar"
                      >
                        {[3, 5, 8, 10, 15, 20, 25, 30].map((num) => {
                          const isSelected = quizCount === num;
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() => {
                                setQuizCount(num);
                                setIsQuizCountOpen(false);
                              }}
                              className={`w-full px-3 py-1.5 rounded-xl text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-[#1D2230] border border-[#8DA2FF]/40 text-[#E8EAE8] font-bold shadow'
                                  : 'text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#1A201A]'
                              }`}
                            >
                              <span>{num} Questions</span>
                              {isSelected && <Check className="w-3.5 h-3.5 text-[#8DA2FF]" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>

            {/* Interactive Output Formats Selector Cards */}
            <div className="space-y-2 pt-1">
              <span className="font-semibold text-[#A8AAA8] text-[11px] block">AI Output Formats:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">

                <motion.label
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    generateCards
                      ? 'bg-gradient-to-r from-[#2C241A] to-[#382D1E] border-[#C0A080] text-[#F3D3B0] shadow-md shadow-[#C0A080]/10'
                      : 'bg-[#0D100D]/80 border-[#2D322D] text-[#A8AAA8] hover:border-[#3E4A3E]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={generateCards}
                      onChange={(e) => setGenerateCards(e.target.checked)}
                      className="hidden"
                    />
                    <span className="text-base">🗂️</span>
                    <span className="font-bold text-xs">Cards</span>
                  </div>
                  {generateCards && <CheckCircle2 className="w-3.5 h-3.5 text-[#C0A080]" />}
                </motion.label>

                <motion.label
                  whileHover={{ scale: 1.02, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  className={`p-3 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                    generateQuiz
                      ? 'bg-gradient-to-r from-[#1F2432] to-[#283248] border-[#8DA2FF] text-[#C2D1FF] shadow-md shadow-[#8DA2FF]/10'
                      : 'bg-[#0D100D]/80 border-[#2D322D] text-[#A8AAA8] hover:border-[#3E4A3E]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={generateQuiz}
                      onChange={(e) => setGenerateQuiz(e.target.checked)}
                      className="hidden"
                    />
                    <span className="text-base">❓</span>
                    <span className="font-bold text-xs">Quiz</span>
                  </div>
                  {generateQuiz && <CheckCircle2 className="w-3.5 h-3.5 text-[#8DA2FF]" />}
                </motion.label>
              </div>
            </div>

            {/* Loading Indicator */}
            {isLoading && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="p-3.5 rounded-2xl bg-[#1C2C1C] border border-[#8BA888]/40 flex items-center gap-2.5 text-xs text-[#8BA888] shadow-md"
              >
                <Loader2 className="w-4 h-4 animate-spin shrink-0 text-[#8BA888]" />
                <span className="font-semibold">{statusStep || 'Synthesizing study deck with Gemini AI...'}</span>
              </motion.div>
            )}

            {/* Actions */}
            <div className="pt-3 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl bg-[#232823] hover:bg-[#2D382D] text-[#A8AAA8] hover:text-[#E8EAE8] font-semibold transition-colors text-xs"
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: 1.03, boxShadow: '0 0 25px rgba(139, 168, 136, 0.4)' }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={isLoading || !topic.trim()}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-[#8BA888] via-[#A8C8A5] to-[#C0A080] hover:from-[#9BB898] hover:to-[#D0B090] disabled:opacity-40 text-[#0F110F] font-extrabold shadow-xl flex items-center gap-2 transition-all cursor-pointer text-xs"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating Study Set...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 fill-[#0F110F]" />
                    <span>Generate Study Deck</span>
                  </>
                )}
              </motion.button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

