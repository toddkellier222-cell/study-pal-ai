import React, { useState, useEffect, useRef } from 'react';
import { TutorMessage, UserPlan, StudyDeck, UserStats, Flashcard, QuizQuestion, StudySummary, TopicCategory } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { MathCodeRenderer } from './MathCodeRenderer';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Sparkles,
  Code,
  Sigma,
  BookOpen,
  Lock,
  Bot,
  User,
  Loader2,
  Brain,
  ChevronRight,
  ChevronDown,
  Check,
  Lightbulb,
  GraduationCap,
  MessageSquare,
  CheckCircle2,
  Paperclip,
  Mic,
  Plus,
  ArrowRight,
  Copy,
  Layers,
  Zap,
} from 'lucide-react';

interface Props {
  userPlan: UserPlan;
  decks?: StudyDeck[];
  userStats?: UserStats;
  onOpenUpgradeModal: () => void;
  onIncrementTutorUsage: () => void;
  onDeckCreated?: (
    newDeck: StudyDeck,
    cards: Flashcard[],
    quizzes: QuizQuestion[],
    summary?: StudySummary
  ) => void;
  onOpenDeckInLibrary?: (deckId: string) => void;
  onBack?: () => void;
}

export const MathCodeTutor: React.FC<Props> = ({
  userPlan,
  decks = [],
  userStats,
  onOpenUpgradeModal,
  onIncrementTutorUsage,
  onDeckCreated,
  onOpenDeckInLibrary,
  onBack,
}) => {
  const { currentLanguage } = useLanguage();
  const [messages, setMessages] = useState<TutorMessage[]>([
    {
      id: 'msg-init',
      role: 'assistant',
      content:
        'Hello! I am your AI Tutor & Problem Solver. Ask me any Math derivation, Coding bug, Science concept, or request custom active recall flashcards.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [selectedTopicType, setSelectedTopicType] = useState<'math' | 'code' | 'general'>('general');
  const [learningStyle, setLearningStyle] = useState<'socratic' | 'eli5' | 'rigorous' | 'code'>('socratic');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const isFreeLimitReached =
    userPlan.tier === 'free' &&
    userPlan.aiTutorQueriesUsedToday >= userPlan.maxFreeTutorQueriesPerDay;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const query = textToSend || inputQuery;
    if (!query.trim() || isLoading) return;

    if (isFreeLimitReached) {
      onOpenUpgradeModal();
      return;
    }

    const userMsg: TutorMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      topicType: selectedTopicType,
      learningStyle,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setAttachedImage(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/generate/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: query,
          topicType: selectedTopicType,
          learningStyle,
          understandingLevel: 'intermediate',
          language: currentLanguage,
          userDecks: decks,
          userStats,
        }),
      });

      const data = await res.json();
      onIncrementTutorUsage();

      let generatedDeckMeta: TutorMessage['generatedDeck'] = undefined;

      if (data.generatedDeck && data.generatedDeck.title) {
        const rawDeck = data.generatedDeck;
        const newDeckId = `deck-tutor-${Date.now()}`;

        const flashcards: Flashcard[] = Array.isArray(rawDeck.flashcards)
          ? rawDeck.flashcards.slice(0, 80).map((f: any, idx: number) => ({
              id: `fc-${newDeckId}-${idx + 1}`,
              deckId: newDeckId,
              question: f.question || `Question ${idx + 1}`,
              answer: f.answer || `Answer ${idx + 1}`,
              explanation: f.explanation || '',
              difficulty: (f.difficulty || 'medium') as any,
              masteryLevel: 0,
              mathFormula: f.mathFormula,
              codeSnippet: f.codeSnippet,
            }))
          : [];

        const quizzes: QuizQuestion[] = Array.isArray(rawDeck.quizzes)
          ? rawDeck.quizzes.slice(0, 30).map((q: any, idx: number) => {
              const rawOpts = Array.isArray(q.options) ? q.options : [];
              let hasCorrect = false;
              const options = rawOpts.map((o: any, oIdx: number) => {
                const isCorrect = Boolean(o.isCorrect);
                if (isCorrect) hasCorrect = true;
                return {
                  id: o.id || `opt-${oIdx + 1}`,
                  text: o.text || `Option ${oIdx + 1}`,
                  isCorrect,
                };
              });
              if (!hasCorrect && options.length > 0) {
                options[0].isCorrect = true;
              }
              return {
                id: `qz-${newDeckId}-${idx + 1}`,
                deckId: newDeckId,
                type: 'multiple_choice' as const,
                prompt: q.prompt || `Quiz Question ${idx + 1}`,
                options,
                correctAnswerId: options.find((o) => o.isCorrect)?.id || options[0]?.id || 'opt-1',
                explanation: q.explanation || '',
                hint: q.hint,
                mathLatex: q.mathLatex,
                codeBlock: q.codeBlock,
              };
            })
          : [];

        const createdDeck: StudyDeck = {
          id: newDeckId,
          title: rawDeck.title || 'AI Tutor Study Set',
          topic: rawDeck.topic || query,
          category: (rawDeck.category as TopicCategory) || 'Custom',
          description: rawDeck.description || 'Generated by AI Tutor',
          createdAt: new Date().toISOString(),
          lastStudiedAt: new Date().toISOString(),
          flashcardCount: flashcards.length,
          quizCount: quizzes.length,
          masteryProgress: 0,
          tags: ['AI Tutor Generated'],
          isOfflineSaved: true,
        };

        if (onDeckCreated && (flashcards.length > 0 || quizzes.length > 0)) {
          onDeckCreated(createdDeck, flashcards, quizzes);
        }

        generatedDeckMeta = {
          id: newDeckId,
          title: createdDeck.title,
          topic: createdDeck.topic,
          category: createdDeck.category,
          description: createdDeck.description,
          flashcardCount: flashcards.length,
          quizCount: quizzes.length,
          previewCards: flashcards.slice(0, 3).map((fc) => ({
            question: fc.question,
            answer: fc.answer,
          })),
        };
      }

      const botMsg: TutorMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: data.explanation || data.answer || 'Here is the step-by-step solution:',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        steps: Array.isArray(data.steps) ? data.steps : undefined,
        verificationQuestion: data.verificationQuestion,
        generatedDeck: generatedDeckMeta,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('Tutor API Error:', err);
      const errorMsg: TutorMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content:
          "I had trouble solving that question. Let's try simplifying or asking about a specific topic!",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMicToggle = () => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      setIsRecording(true);
      setTimeout(() => {
        setIsRecording(false);
        setInputQuery('Explain the proof for Euler\'s identity e^(i*pi) + 1 = 0');
      }, 2500);
    }
  };

  const handleImageUploadSim = () => {
    setAttachedImage('https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=400&q=80');
    setInputQuery('Solve this calculus problem step-by-step:');
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const quickPrompts = [
    { label: 'Solve Calc Derivative', query: 'Solve step-by-step: Find the derivative of f(x) = x^3 * e^(2x)', icon: Sigma },
    { label: 'Debug Python Recursion', query: 'Explain how recursion works in Python with a clean code example', icon: Code },
    { label: 'Create 10 Flashcards', query: 'Create 10 active recall flashcards for Organic Chemistry mechanisms', icon: Sparkles },
    { label: 'Explain Quantum Physics', query: 'Explain quantum entanglement simply using Socratic analogies', icon: Brain },
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto w-full bg-[#0D110D] text-[#E8EAE8] font-sans overflow-hidden">
      {/* Top Bar Header */}
      <div className="p-4 sm:p-5 border-b border-[#222E22] bg-[#121712] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#38EF7D] to-[#11998E] flex items-center justify-center text-[#0A0D0A] font-black shadow-lg shadow-[#38EF7D]/15">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base sm:text-lg text-[#E8EAE8]">AI Tutor</h1>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#38EF7D] bg-[#1B2A1C] border border-[#2D452E] px-2 py-0.5 rounded-full">
                24/7 Active
              </span>
            </div>
            <p className="text-xs text-[#8E928E]">Step-by-step explanations • Instant flashcard & quiz generation</p>
          </div>
        </div>

        {/* Free Queries Counter Badge */}
        <div className="flex items-center gap-2">
          {userPlan.tier === 'free' ? (
            <button
              onClick={onOpenUpgradeModal}
              className="px-3 py-1.5 rounded-xl bg-[#1D2B1E] border border-[#38EF7D]/40 text-[#38EF7D] hover:bg-[#253A26] text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>
                {Math.max(0, userPlan.maxFreeTutorQueriesPerDay - userPlan.aiTutorQueriesUsedToday)} Free Left
              </span>
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-[#1D2B1E] border border-[#38EF7D]/40 text-[#38EF7D] text-xs font-bold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Pro Unlimited</span>
            </span>
          )}
        </div>
      </div>

      {/* Quick Topic Type Pills */}
      <div className="px-4 py-2.5 bg-[#0F140F] border-b border-[#1E281E] flex items-center justify-between gap-2 overflow-x-auto custom-scrollbar shrink-0">
        <div className="flex items-center gap-2">
          {[
            { id: 'general', label: 'All Subjects', icon: Brain },
            { id: 'math', label: 'Math & Derivations', icon: Sigma },
            { id: 'code', label: 'Coding & Algorithms', icon: Code },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSel = selectedTopicType === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedTopicType(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                  isSel
                    ? 'bg-[#38EF7D] text-[#0A0D0A] shadow-md shadow-[#38EF7D]/15'
                    : 'bg-[#141A14] text-[#8E928E] hover:text-[#E8EAE8] border border-[#222E22]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Style Selector */}
        <div className="flex items-center gap-1 text-[11px] text-[#8E928E]">
          <span className="hidden sm:inline font-bold">Style:</span>
          <select
            value={learningStyle}
            onChange={(e) => setLearningStyle(e.target.value as any)}
            className="bg-[#141A14] border border-[#222E22] text-[#E8EAE8] font-bold text-xs rounded-xl px-2.5 py-1 outline-none cursor-pointer"
          >
            <option value="socratic">Socratic Guide</option>
            <option value="eli5">Simple ELI5</option>
            <option value="rigorous">Rigorous Exam Proof</option>
            <option value="code">Code & Syntax First</option>
          </select>
        </div>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 custom-scrollbar">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 max-w-3xl ${
              msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
            }`}
          >
            {/* Avatar */}
            <div
              className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-black ${
                msg.role === 'user'
                  ? 'bg-[#283A29] text-[#38EF7D] border border-[#38EF7D]/30'
                  : 'bg-gradient-to-br from-[#38EF7D] to-[#11998E] text-[#0A0D0A]'
              }`}
            >
              {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>

            {/* Bubble Content */}
            <div className={`space-y-3 max-w-2xl ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
              <div
                className={`p-4 rounded-3xl text-xs sm:text-sm leading-relaxed shadow-lg ${
                  msg.role === 'user'
                    ? 'bg-[#1C2C1D] text-[#E8EAE8] border border-[#38EF7D]/30 rounded-tr-none'
                    : 'bg-[#141A14] text-[#E8EAE8] border border-[#222E22] rounded-tl-none'
                }`}
              >
                <MathCodeRenderer content={msg.content} />

                {/* Step-by-Step Cards */}
                {msg.steps && msg.steps.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-[#222E22] pt-3 text-left">
                    <span className="text-[10px] font-black uppercase tracking-wider text-[#38EF7D] block">
                      Step-By-Step Solution Break Down:
                    </span>
                    {msg.steps.map((st) => (
                      <div
                        key={st.stepNumber}
                        className="p-3 rounded-2xl bg-[#0D120D] border border-[#1E281E] space-y-1"
                      >
                        <div className="flex items-center gap-2 font-bold text-xs text-[#38EF7D]">
                          <span className="w-5 h-5 rounded-lg bg-[#1B2A1C] flex items-center justify-center text-[10px]">
                            {st.stepNumber}
                          </span>
                          <span>{st.title}</span>
                        </div>
                        <p className="text-xs text-[#A8AAA8] pl-7">{st.content}</p>
                        {st.codeOrMath && (
                          <div className="pl-7 pt-1">
                            <MathCodeRenderer content={st.codeOrMath} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Generated Deck Card */}
                {msg.generatedDeck && (
                  <div className="mt-4 p-4 rounded-2xl bg-[#1A281B] border border-[#38EF7D]/40 space-y-3 text-left">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#38EF7D]" />
                        <span className="font-extrabold text-xs text-[#E8EAE8]">{msg.generatedDeck.title}</span>
                      </div>
                      <span className="text-[10px] font-bold text-[#38EF7D] bg-[#233824] px-2 py-0.5 rounded-full">
                        {msg.generatedDeck.flashcardCount} Cards • {msg.generatedDeck.quizCount} Quizzes
                      </span>
                    </div>

                    <p className="text-xs text-[#A8AAA8]">{msg.generatedDeck.description}</p>

                    {onOpenDeckInLibrary && (
                      <button
                        onClick={() => onOpenDeckInLibrary(msg.generatedDeck!.id)}
                        className="w-full py-2.5 rounded-xl bg-[#38EF7D] text-[#0A0D0A] font-black text-xs hover:bg-[#4ADE80] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Open Active Recall Deck in Library</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Timestamp & Copy Action */}
              <div className="flex items-center gap-2 px-1 text-[10px] text-[#555E55]">
                <span>{msg.timestamp}</span>
                {msg.role === 'assistant' && (
                  <button
                    onClick={() => handleCopyText(msg.id, msg.content)}
                    className="hover:text-[#E8EAE8] transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    {copiedId === msg.id ? <Check className="w-3 h-3 text-[#38EF7D]" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-3 text-xs text-[#38EF7D] p-3 rounded-2xl bg-[#141A14] border border-[#222E22] w-max">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="font-bold">AI Tutor analyzing question and generating step-by-step solution...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Action Prompt Chips */}
      {messages.length <= 2 && (
        <div className="px-4 py-2 bg-[#0F140F] border-t border-[#1E281E] overflow-x-auto custom-scrollbar flex items-center gap-2 shrink-0">
          <span className="text-[10px] font-bold text-[#8E928E] uppercase shrink-0">Quick Ask:</span>
          {quickPrompts.map((p) => {
            const Icon = p.icon;
            return (
              <button
                key={p.label}
                onClick={() => handleSendMessage(p.query)}
                className="px-3 py-1.5 rounded-xl bg-[#141A14] hover:bg-[#1C261C] border border-[#222E22] text-xs font-medium text-[#A8AAA8] hover:text-[#38EF7D] whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Icon className="w-3.5 h-3.5 text-[#38EF7D]" />
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Image Attachment Preview */}
      {attachedImage && (
        <div className="px-4 pt-2 bg-[#121712] flex items-center gap-2 shrink-0">
          <div className="relative group">
            <img src={attachedImage} alt="Homework Attachment" className="w-12 h-12 rounded-xl object-cover border border-[#38EF7D]" />
            <button
              onClick={() => setAttachedImage(null)}
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#2C1818] text-[#F87171] font-bold text-[10px] flex items-center justify-center"
            >
              ✕
            </button>
          </div>
          <span className="text-xs text-[#38EF7D] font-bold">Image attached for problem solving</span>
        </div>
      )}

      {/* Input Dock */}
      <div className="p-3 sm:p-4 bg-[#121712] border-t border-[#222E22] shrink-0">
        <div className="p-2.5 rounded-2xl bg-[#0D110D] border border-[#222E22] focus-within:border-[#38EF7D] transition-colors flex items-center gap-2">
          {/* Homework photo upload button */}
          <button
            type="button"
            onClick={handleImageUploadSim}
            className="p-2 rounded-xl text-[#8E928E] hover:text-[#38EF7D] hover:bg-[#1A221A] transition-colors cursor-pointer"
            title="Attach problem photo or diagram"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          {/* Text Input */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={
              isFreeLimitReached
                ? 'Free query limit reached today. Click Upgrade for unlimited AI Tutor.'
                : 'Ask a math question, code bug, or request flashcards...'
            }
            disabled={isFreeLimitReached}
            className="flex-1 bg-transparent text-xs sm:text-sm text-[#E8EAE8] placeholder-[#555E55] outline-none resize-none font-medium max-h-28 custom-scrollbar"
          />

          {/* Voice Mic Button */}
          <button
            type="button"
            onClick={handleMicToggle}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              isRecording
                ? 'bg-[#2C1818] text-[#F87171] animate-pulse'
                : 'text-[#8E928E] hover:text-[#38EF7D] hover:bg-[#1A221A]'
            }`}
            title="Voice Input"
          >
            <Mic className="w-4 h-4" />
          </button>

          {/* Send Button */}
          <button
            type="button"
            onClick={() => handleSendMessage()}
            disabled={!inputQuery.trim() || isLoading}
            className="p-2.5 rounded-xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black disabled:opacity-40 hover:scale-105 active:scale-95 transition-all cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
