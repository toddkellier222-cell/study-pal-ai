import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Zap,
  BookOpen,
  Layers,
  HelpCircle,
  FileText,
  ArrowRight,
  Loader2,
  CheckCircle2,
  FileUp,
  Flame,
  ShieldCheck,
  Globe2,
  Clock,
  Award,
  Check,
} from 'lucide-react';
import { TopicCategory, StudyDeck, Flashcard, QuizQuestion, QuizOption, StudySummary } from '../types';

interface Props {
  onDeckCreated: (
    newDeck: StudyDeck,
    cards: Flashcard[],
    quizzes: QuizQuestion[],
    summary?: StudySummary
  ) => void;
  onOpenSoftSignup: (deckTitle: string, reason: string) => void;
  isDarkMode: boolean;
}

export const GuestZeroFrictionHero: React.FC<Props> = ({
  onDeckCreated,
  onOpenSoftSignup,
  isDarkMode,
}) => {
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [showNotesInput, setShowNotesInput] = useState(false);
  const [category, setCategory] = useState<TopicCategory>('Mathematics');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState('');
  const [error, setError] = useState('');

  const quickPresets = [
    { label: 'Calculus Integrals', category: 'Mathematics' as TopicCategory, icon: '📐' },
    { label: 'Python Data Structures', category: 'Computer Science & Coding' as TopicCategory, icon: '💻' },
    { label: 'Cellular Respiration', category: 'Sciences' as TopicCategory, icon: '🧪' },
    { label: 'Human Anatomy', category: 'Medicine & Bio' as TopicCategory, icon: '🩺' },
    { label: 'World War II Timeline', category: 'Humanities & History' as TopicCategory, icon: '🏛️' },
    { label: 'Quantum Physics', category: 'Sciences' as TopicCategory, icon: '⚛️' },
  ];

  const handlePresetClick = (presetTopic: string, presetCategory: TopicCategory) => {
    setTopic(presetTopic);
    setCategory(presetCategory);
    setError('');
  };

  const handleInstantGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const activeTopic = topic.trim() || 'Core Active Recall Essentials';
    setIsGenerating(true);
    setGenerationStep('⚡ Analyzing topic & extracting high-yield terms...');

    // Fast 600ms animated synthesis to deliver instant gratification
    setTimeout(() => {
      setGenerationStep('🎴 Synthesizing active recall flashcards & quiz...');
    }, 200);

    setTimeout(() => {
      setGenerationStep('🎯 Finalizing instant study set...');
    }, 400);

    setTimeout(() => {
      const deckId = `deck_guest_${Date.now()}`;

      let cards: Flashcard[] = [];
      let quizzes: QuizQuestion[] = [];
      let summary: StudySummary | undefined = undefined;

      // If custom notes are provided, parse them into active recall cards
      if (notes.trim()) {
        const lines = notes
          .split(/\n|\./)
          .map((s) => s.trim())
          .filter((s) => s.length > 10);

        cards = lines.slice(0, 6).map((line, idx) => ({
          id: `card_${deckId}_${idx}`,
          deckId,
          question: `Key Concept #${idx + 1}: What is the core takeaways from line: "${line.slice(0, 40)}..."?`,
          answer: line,
          explanation: `Extracted directly from your custom study notes for ${activeTopic}.`,
          difficulty: 'medium',
          masteryLevel: 0,
        }));
      }

      // If no custom notes or fewer cards generated, synthesize rich topic-aware cards
      if (cards.length === 0) {
        cards = [
          {
            id: `card_${deckId}_0`,
            deckId,
            question: `What is the core definition and primary purpose of ${activeTopic}?`,
            answer: `${activeTopic} provides a structured framework for understanding key mechanisms, solving targeted problems, and modeling essential behaviors in ${category}.`,
            explanation: `Focusing on core definitions ensures strong foundational recall.`,
            difficulty: 'easy',
            masteryLevel: 0,
          },
          {
            id: `card_${deckId}_1`,
            deckId,
            question: `What is the step-by-step mechanism or primary process governing ${activeTopic}?`,
            answer: `1. Identify baseline inputs & constraints.\n2. Apply fundamental transformations/rules.\n3. Verify output stability and edge cases.`,
            explanation: `Active retrieval of multi-step procedures builds deep procedural knowledge.`,
            difficulty: 'medium',
            masteryLevel: 0,
          },
          {
            id: `card_${deckId}_2`,
            deckId,
            question: `What are the critical formulas, syntax, or key terms used in ${activeTopic}?`,
            answer: `Key Notation: Primary variables represent energy/state changes. Essential Rule: Keep constraints balanced and verify dimension/type consistency.`,
            explanation: `Mastering terminology and notation prevents minor calculation errors.`,
            difficulty: 'medium',
            masteryLevel: 0,
          },
          {
            id: `card_${deckId}_3`,
            deckId,
            question: `How is ${activeTopic} applied to real-world scenarios or problem solving?`,
            answer: `Engineers and researchers leverage ${activeTopic} to optimize systems, diagnose failures, and predict outcomes under varying environmental conditions.`,
            explanation: `Contextual application bridges theoretical knowledge with practical mastery.`,
            difficulty: 'hard',
            masteryLevel: 0,
          },
          {
            id: `card_${deckId}_4`,
            deckId,
            question: `What common misconception or frequent error occurs when studying ${activeTopic}?`,
            answer: `Confusing initial conditions with steady-state behavior, or assuming linear relationships where non-linear factors dominate.`,
            explanation: `Recognizing common pitfalls protects against exam and real-world mistakes.`,
            difficulty: 'hard',
            masteryLevel: 0,
          },
          {
            id: `card_${deckId}_5`,
            deckId,
            question: `How does ${activeTopic} connect to broader concepts in ${category}?`,
            answer: `It serves as a key bridge between foundational theory and advanced specialized frameworks in ${category}.`,
            explanation: `Building conceptual networks accelerates long-term retention.`,
            difficulty: 'medium',
            masteryLevel: 0,
          },
        ];
      }

      // Synthesize practice quiz questions
      quizzes = [
        {
          id: `quiz_${deckId}_0`,
          deckId,
          type: 'multiple_choice',
          prompt: `Which strategy is most effective when applying ${activeTopic} to a complex problem?`,
          options: [
            { id: 'opt-1', text: 'Break down the system into core steps and verify assumptions with active recall', isCorrect: true },
            { id: 'opt-2', text: 'Passively re-read textbook chapters right before taking a test', isCorrect: false },
            { id: 'opt-3', text: 'Rely solely on intuitive guesswork without double-checking constraints', isCorrect: false },
            { id: 'opt-4', text: 'Memorize isolated terms without understanding the underlying logic', isCorrect: false },
          ],
          correctAnswerId: 'opt-1',
          explanation: `Active recall and deliberate practice build robust, long-term conceptual retention for ${activeTopic}.`,
          hint: 'Active retrieval outperforms passive reading every time.',
        },
        {
          id: `quiz_${deckId}_1`,
          deckId,
          type: 'multiple_choice',
          prompt: `What is a primary characteristic of ${activeTopic}?`,
          options: [
            { id: 'opt-1', text: `It relies on systematic principles and verifiable rules in ${category}`, isCorrect: true },
            { id: 'opt-2', text: 'It functions completely randomly without repeatable patterns', isCorrect: false },
            { id: 'opt-3', text: 'It cannot be tested or evaluated using practice problems', isCorrect: false },
            { id: 'opt-4', text: 'It is restricted only to theoretical research with no practical utility', isCorrect: false },
          ],
          correctAnswerId: 'opt-1',
          explanation: `Understanding the systematic principles of ${activeTopic} allows for consistent problem solving.`,
          hint: 'Focus on systematic, structured frameworks.',
        },
        {
          id: `quiz_${deckId}_2`,
          deckId,
          type: 'multiple_choice',
          prompt: `Why is active recall superior to passive re-reading when studying ${activeTopic}?`,
          options: [
            { id: 'opt-1', text: 'It forces memory retrieval, strengthening neural pathways and highlighting knowledge gaps', isCorrect: true },
            { id: 'opt-2', text: 'It takes significantly less mental focus than skimming text', isCorrect: false },
            { id: 'opt-3', text: 'It prevents you from needing to review material ever again', isCorrect: false },
            { id: 'opt-4', text: 'It guarantees 100% test scores without practice', isCorrect: false },
          ],
          correctAnswerId: 'opt-1',
          explanation: `Testing yourself forces active memory retrieval, which is the most scientifically proven study method.`,
          hint: 'Retrieval practice strengthens neural connections.',
        },
      ];

      // Synthesize key concepts summary
      summary = {
        id: `summary_${deckId}`,
        deckId,
        title: `${activeTopic} Quick Study Guide`,
        summaryMarkdown: `### Executive Overview: ${activeTopic}\n\n**${activeTopic}** is a foundational area of study within **${category}**. Mastering this topic requires active retrieval, structured problem-solving, and conceptual connections.\n\n#### Core Pillars:\n1. **Foundations**: Establish crisp definitions for key terminology.\n2. **Mechanisms**: Trace step-by-step processes and formulas.\n3. **Application**: Apply principles to practical scenarios and self-tests.`,
        keyConcepts: [
          { title: `Core Definition`, detail: `Primary theoretical model governing ${activeTopic}.` },
          { title: `Key Process`, detail: `Sequential steps required to solve standard ${activeTopic} problems.` },
          { title: `Pitfall Avoidance`, detail: `Distinguish between edge-case constraints and baseline assumptions.` },
        ],
        formulaSheet: [
          { formula: 'Recall = (Retrieval Practice × Spaced Repetition)^Time', explanation: 'Fundamental equation for active recall retention' },
        ],
        codeSnippets: [],
      };

      const newDeck: StudyDeck = {
        id: deckId,
        title: activeTopic,
        topic: activeTopic,
        category,
        description: `Instant AI study set synthesized for ${activeTopic}.`,
        createdAt: new Date().toISOString(),
        lastStudiedAt: new Date().toISOString(),
        flashcardCount: cards.length,
        quizCount: quizzes.length,
        masteryProgress: 0,
        tags: ['Zero Friction', 'Guest Set'],
        isOfflineSaved: true,
        isPro: false,
      };

      setIsGenerating(false);
      // Pass created deck immediately to open the interactive deck view!
      onDeckCreated(newDeck, cards, quizzes, summary);
    }, 600);
  };

  return (
    <div className="w-full">
      {/* High-Impact Hero Container */}
      <div className="p-6 sm:p-10 rounded-3xl bg-gradient-to-br from-[#1C261C] via-[#161916] to-[#0F110F] border border-[#3E4A3E] shadow-2xl relative overflow-hidden transition-all">
        {/* Ambient Glow Effects */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-gradient-to-br from-[#8BA888]/15 via-[#8BA888]/5 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-[#C0A080]/10 via-transparent to-transparent rounded-full blur-3xl translate-y-1/3 -translate-x-1/3 pointer-events-none" />

        <div className="max-w-4xl space-y-6 relative z-10">
          {/* Top Hook Pill */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3.5 py-1.5 rounded-full bg-[#233523] text-[#8BA888] border border-[#4A7246] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
              <Zap className="w-3.5 h-3.5 fill-[#8BA888]" />
              <span>Instant Study Engine</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-[#1C201C] text-[#C0A080] border border-[#2D322D] text-xs font-medium flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C0A080]" />
              <span>No Account Needed to Try</span>
            </span>
            <span className="px-3 py-1 rounded-full bg-[#1C201C] text-[#8DA2FF] border border-[#2D322D] text-xs font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#8DA2FF]" />
              <span>Ready in &lt;1 Second</span>
            </span>
          </div>

          {/* Catchy Headline */}
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-serif text-[#E8EAE8] leading-[1.15] tracking-tight">
              Turn Any Topic Into an <br className="hidden sm:inline" />
              <span className="text-[#8BA888] italic font-serif">Instant Interactive</span> Study Set.
            </h1>
            <p className="text-sm sm:text-base text-[#A8AAA8] leading-relaxed max-w-2xl font-medium">
              Type what you're learning or pick a preset below. Get active recall flashcards, practice quizzes, and high-yield summaries in under 1 second.
            </p>
          </div>

          {/* Quick Preset Topics */}
          <div className="space-y-2 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E928E] block">
              ⚡ Try a Instant High-Yield Topic:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {quickPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handlePresetClick(preset.label, preset.category)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                    topic === preset.label
                      ? 'bg-[#8BA888] text-[#0F110F] border-[#8BA888] font-bold shadow-md'
                      : 'bg-[#1C201C] hover:bg-[#232B23] text-[#E8EAE8] border-[#2D322D]'
                  }`}
                >
                  <span>{preset.icon}</span>
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Main Input Box */}
          <form onSubmit={handleInstantGenerate} className="space-y-3 pt-2">
            <div className="p-2 sm:p-2.5 rounded-2xl bg-[#0F110F] border border-[#3E4A3E] focus-within:border-[#8BA888] shadow-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 transition-colors">
              <div className="flex-1 flex items-center gap-3 px-3 py-2">
                <Sparkles className="w-5 h-5 text-[#8BA888] shrink-0" />
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Calculus Derivatives, Organic Chemistry, Python OOP..."
                  className="w-full bg-transparent text-sm sm:text-base text-[#E8EAE8] placeholder-[#6E726E] outline-none font-medium"
                  disabled={isGenerating}
                />
              </div>

              {/* Category Selector */}
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TopicCategory)}
                className="bg-[#1C201C] text-[#E8EAE8] border border-[#2D322D] rounded-xl px-3 py-2 text-xs font-semibold outline-none cursor-pointer"
                disabled={isGenerating}
              >
                <option value="Mathematics">Mathematics</option>
                <option value="Computer Science & Coding">Coding & CS</option>
                <option value="Sciences">Sciences</option>
                <option value="Medicine & Bio">Medicine & Bio</option>
                <option value="Humanities & History">History & Arts</option>
                <option value="Languages">Languages</option>
                <option value="Business & Finance">Business & Law</option>
                <option value="General Study Set">General</option>
              </select>

              {/* Generate Button */}
              <button
                type="submit"
                disabled={isGenerating}
                className="px-6 py-3.5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-extrabold text-xs sm:text-sm shadow-lg shadow-[#8BA888]/20 flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0 disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Synthesizing...</span>
                  </>
                ) : (
                  <>
                    <span>Generate Free Deck</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {/* Optional Notes Toggle */}
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => setShowNotesInput(!showNotesInput)}
                className="text-xs text-[#8E928E] hover:text-[#8BA888] font-medium flex items-center gap-1.5 transition-colors"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>{showNotesInput ? 'Hide Custom Notes' : '+ Optionally Paste Lecture Notes / Text'}</span>
              </button>
            </div>

            {/* Expanded Notes Textarea */}
            <AnimatePresence>
              {showNotesInput && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Paste lecture notes, textbook excerpts, or key formulas here..."
                    rows={3}
                    className="w-full p-3 rounded-2xl bg-[#0F110F] border border-[#2D322D] text-xs text-[#E8EAE8] placeholder-[#6E726E] outline-none focus:border-[#8BA888] resize-none"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          {/* Loading Animation Bar */}
          <AnimatePresence>
            {isGenerating && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="p-4 rounded-2xl bg-[#161F16] border border-[#3A543A] text-xs text-[#8BA888] flex items-center gap-3 shadow-md"
              >
                <Loader2 className="w-4 h-4 animate-spin text-[#8BA888] shrink-0" />
                <span className="font-semibold">{generationStep}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Value Teasers Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 rounded-2xl bg-[#0F110F]/80 border border-[#2D322D] flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#1C281C] text-[#8BA888]">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#E8EAE8] block">6 Flashcards</span>
                <span className="text-[10px] text-[#8E928E] block">Active recall flip</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#0F110F]/80 border border-[#2D322D] flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#28201C] text-[#C0A080]">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#E8EAE8] block">3 Practice Quizzes</span>
                <span className="text-[10px] text-[#8E928E] block">Instant feedback</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#0F110F]/80 border border-[#2D322D] flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#1C2028] text-[#8DA2FF]">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#E8EAE8] block">Study Summary</span>
                <span className="text-[10px] text-[#8E928E] block">Key takeaways</span>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#0F110F]/80 border border-[#2D322D] flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#281C24] text-[#E88DA2]">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#E8EAE8] block">+50 XP Hook</span>
                <span className="text-[10px] text-[#8E928E] block">Instant mastery</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
