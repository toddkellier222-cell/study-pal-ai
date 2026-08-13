import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Flashcard } from '../types';
import { MathCodeRenderer } from './MathCodeRenderer';
import {
  RotateCw,
  Volume2,
  CheckCircle2,
  AlertCircle,
  Award,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  Edit3,
  Plus,
  Trash2,
  Trophy,
  RefreshCw,
  Layers,
  HelpCircle,
  X,
  Search,
  Zap,
  Flame,
  Check,
  Target
} from 'lucide-react';

interface Props {
  flashcards: Flashcard[];
  deckTitle: string;
  onFinishStudy: (updatedCards: Flashcard[]) => void;
  onBack: () => void;
  onAwardXp?: (amount: number, reason: string) => void;
  onGenerateMoreForTopic?: (topic: string) => void;
}

export const FlashcardViewer: React.FC<Props> = ({
  flashcards,
  deckTitle,
  onFinishStudy,
  onBack,
  onAwardXp,
  onGenerateMoreForTopic,
}) => {
  const [cards, setCards] = useState<Flashcard[]>(flashcards);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  // Manage/Edit Cards Modal state
  const [showManageModal, setShowManageModal] = useState(false);
  const [manageSearchQuery, setManageSearchQuery] = useState('');
  const [editingCards, setEditingCards] = useState<Flashcard[]>(flashcards);
  const [newQuestion, setNewQuestion] = useState('');
  const [newAnswer, setNewAnswer] = useState('');
  const [newExplanation, setNewExplanation] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Ratings tracking during session
  const [ratingsStats, setRatingsStats] = useState({ easy: 0, good: 0, hard: 0 });
  const [weakCardIndices, setWeakCardIndices] = useState<number[]>([]);
  const [xpAwarded, setXpAwarded] = useState(false);

  // Sync prop changes if external cards update
  useEffect(() => {
    setCards(flashcards);
    setEditingCards(flashcards);
  }, [flashcards]);

  if (!cards || cards.length === 0) {
    return (
      <div className="p-8 text-center max-w-md mx-auto my-12 bg-[#161916] rounded-2xl border border-[#2D322D] shadow-2xl space-y-4">
        <AlertCircle className="w-12 h-12 text-[#C0A080] mx-auto" />
        <h3 className="text-lg font-bold text-[#E8EAE8]">No Flashcards in this Deck</h3>
        <p className="text-xs text-[#A8AAA8]">
          Add custom flashcards manually or use AI Studio to generate cards.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={() => {
              setEditingCards(cards);
              setShowManageModal(true);
            }}
            className="px-4 py-2 rounded-xl bg-[#8BA888] text-[#0F110F] text-xs font-bold hover:bg-[#A1BF9E] transition-colors"
          >
            + Add First Flashcard
          </button>
          <button
            onClick={onBack}
            className="px-4 py-2 rounded-xl bg-[#232823] text-[#E8EAE8] border border-[#3E4A3E] text-xs font-semibold hover:bg-[#2D382D] transition-colors"
          >
            Back to Deck
          </button>
        </div>

        {/* Edit Modal even if empty */}
        {showManageModal && renderManageModal()}
      </div>
    );
  }

  const currentCard = cards[currentIndex] || cards[0];
  const progressPercent = Math.round(((currentIndex + 1) / cards.length) * 100);

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if ('speechSynthesis' in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      } else {
        const textToSay = isFlipped ? currentCard.answer : currentCard.question;
        const utterance = new SpeechSynthesisUtterance(textToSay);
        utterance.rate = 0.95;
        utterance.onend = () => setIsSpeaking(false);
        setIsSpeaking(true);
        window.speechSynthesis.speak(utterance);
      }
    }
  };

  const handleRateDifficulty = (rating: 'hard' | 'good' | 'easy') => {
    const updated = [...cards];
    let deltaMastery = 0;
    if (rating === 'easy') deltaMastery = 20;
    if (rating === 'good') deltaMastery = 10;
    if (rating === 'hard') deltaMastery = -15;

    const currentMastery = currentCard.masteryLevel ?? 50;
    const newMastery = Math.min(100, Math.max(0, currentMastery + deltaMastery));

    updated[currentIndex] = {
      ...currentCard,
      masteryLevel: newMastery,
      lastReviewed: new Date().toISOString(),
    };

    setCards(updated);
    onFinishStudy(updated);

    // Track statistics
    setRatingsStats((prev) => ({
      ...prev,
      [rating]: prev[rating] + 1,
    }));

    if (rating === 'hard' || newMastery < 60) {
      if (!weakCardIndices.includes(currentIndex)) {
        setWeakCardIndices((prev) => [...prev, currentIndex]);
      }
    }

    setIsFlipped(false);

    if (currentIndex < cards.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      // Completed last card!
      setIsCompleted(true);
      if (!xpAwarded && onAwardXp) {
        onAwardXp(50, 'Completed Flashcard Deck');
        setXpAwarded(true);
      }
    }
  };

  const handleRepeatWholeDeck = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompleted(false);
    setRatingsStats({ easy: 0, good: 0, hard: 0 });
    setWeakCardIndices([]);
  };

  const handleRepeatWeakCards = () => {
    if (weakCardIndices.length > 0) {
      const weakCards = cards.filter((_, idx) => weakCardIndices.includes(idx));
      setCards(weakCards);
      setCurrentIndex(0);
      setIsFlipped(false);
      setIsCompleted(false);
      setRatingsStats({ easy: 0, good: 0, hard: 0 });
      setWeakCardIndices([]);
    } else {
      // If no cards were marked hard, filter cards with mastery < 80
      const weakByMastery = cards.filter((c) => (c.masteryLevel ?? 50) < 80);
      if (weakByMastery.length > 0) {
        setCards(weakByMastery);
      }
      setCurrentIndex(0);
      setIsFlipped(false);
      setIsCompleted(false);
      setRatingsStats({ easy: 0, good: 0, hard: 0 });
    }
  };

  const handleSaveEditedCards = () => {
    setCards(editingCards);
    onFinishStudy(editingCards);
    setShowManageModal(false);
    if (currentIndex >= editingCards.length) {
      setCurrentIndex(Math.max(0, editingCards.length - 1));
    }
  };

  const handleAddNewCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim() || !newAnswer.trim()) return;

    const newCard: Flashcard = {
      id: `card_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      deckId: cards[0]?.deckId || 'deck_custom',
      question: newQuestion.trim(),
      answer: newAnswer.trim(),
      explanation: newExplanation.trim() || undefined,
      difficulty: 'medium',
      masteryLevel: 50,
    };

    const updated = [newCard, ...editingCards];
    setEditingCards(updated);
    setNewQuestion('');
    setNewAnswer('');
    setNewExplanation('');
    setShowAddForm(false);
  };

  const handleDeleteCardInModal = (id: string) => {
    const updated = editingCards.filter((c) => c.id !== id);
    setEditingCards(updated);
  };

  // RENDER END PAGE / COMPLETION VIEW
  if (isCompleted) {
    const totalReviewed = ratingsStats.easy + ratingsStats.good + ratingsStats.hard || cards.length;
    const avgMastery = Math.round(
      cards.reduce((acc, c) => acc + (c.masteryLevel ?? 50), 0) / cards.length
    );

    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl bg-[#161916] border border-[#2D322D] shadow-2xl space-y-6 my-4 relative overflow-hidden"
      >
        {/* Subtle Ambient Background Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 bg-[#8BA888]/10 rounded-full blur-3xl pointer-events-none" />

        {/* Celebration Header */}
        <div className="text-center space-y-3 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-[#2D382D] border border-[#3E4A3E] text-[#8BA888] flex items-center justify-center mx-auto shadow-inner relative">
            <Trophy className="w-8 h-8 text-[#8BA888]" />
            <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#8BA888] rounded-full animate-ping opacity-75" />
          </div>

          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#232823] border border-[#3E4A3E] text-[#8BA888] text-xs font-bold uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5 fill-[#8BA888]" />
              <span>Session Mastered</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#E8EAE8]">
              Great Job Reviewing!
            </h2>
            <p className="text-xs sm:text-sm text-[#A8AAA8] max-w-md mx-auto">
              You reviewed all {cards.length} cards in <strong className="text-[#E8EAE8]">"{deckTitle}"</strong>.
            </p>
          </div>

          {/* XP Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-r from-[#232823] via-[#2D382D] to-[#232823] border border-[#3E4A3E] shadow-md">
            <Award className="w-5 h-5 text-[#C0A080]" />
            <span className="text-sm font-extrabold text-[#E8EAE8]">+50 XP Awarded</span>
          </div>
        </div>

        {/* Performance Breakdown Cards */}
        <div className="grid grid-cols-3 gap-3 relative z-10">
          <div className="p-4 rounded-2xl bg-[#0F110F] border border-[#2D322D] text-center space-y-1">
            <span className="text-[11px] font-semibold text-[#8BA888] uppercase tracking-wider block">
              Easy / Mastered
            </span>
            <span className="text-xl font-bold text-[#E8EAE8]">{ratingsStats.easy}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#0F110F] border border-[#2D322D] text-center space-y-1">
            <span className="text-[11px] font-semibold text-[#A8AAA8] uppercase tracking-wider block">
              Good Recall
            </span>
            <span className="text-xl font-bold text-[#E8EAE8]">{ratingsStats.good}</span>
          </div>

          <div className="p-4 rounded-2xl bg-[#0F110F] border border-[#2D322D] text-center space-y-1">
            <span className="text-[11px] font-semibold text-[#C0A080] uppercase tracking-wider block">
              Needs Review
            </span>
            <span className="text-xl font-bold text-[#C0A080]">{ratingsStats.hard}</span>
          </div>
        </div>

        {/* Overall Mastery Bar */}
        <div className="p-4 rounded-2xl bg-[#0F110F] border border-[#2D322D] space-y-2 relative z-10">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#A8AAA8]">Overall Topic Mastery</span>
            <span className="text-[#8BA888]">{avgMastery}%</span>
          </div>
          <div className="w-full bg-[#161916] rounded-full h-2 overflow-hidden border border-[#2D322D]">
            <div
              className="bg-[#8BA888] h-full transition-all duration-500 rounded-full"
              style={{ width: `${avgMastery}%` }}
            />
          </div>
        </div>

        {/* Action Options Grid */}
        <div className="space-y-3 pt-2 relative z-10">
          <h4 className="text-xs font-bold text-[#A8AAA8] uppercase tracking-wider text-center">
            What would you like to do next?
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleRepeatWholeDeck}
              className="p-4 rounded-2xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4 text-[#0F110F]" />
              <span>Repeat Whole Deck ({cards.length})</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleRepeatWeakCards}
              className="p-4 rounded-2xl bg-[#232823] hover:bg-[#2D382D] border border-[#3E4A3E] text-[#E8EAE8] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Target className="w-4 h-4 text-[#C0A080]" />
              <span>
                {weakCardIndices.length > 0
                  ? `Review Weak Cards (${weakCardIndices.length})`
                  : 'Practice Low Mastery Cards'}
              </span>
            </motion.button>

            {onGenerateMoreForTopic && (
              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onGenerateMoreForTopic(deckTitle)}
                className="p-4 rounded-2xl bg-[#38332D] hover:bg-[#474039] border border-[#C0A080]/30 text-[#C0A080] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#C0A080]" />
                <span>Generate More Cards for Topic</span>
              </motion.button>
            )}

            <motion.button
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setEditingCards(cards);
                setShowManageModal(true);
              }}
              className="p-4 rounded-2xl bg-[#1D221D] hover:bg-[#283028] border border-[#2D322D] text-[#E8EAE8] font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Edit3 className="w-4 h-4 text-[#8BA888]" />
              <span>Edit / Add Flashcards</span>
            </motion.button>
          </div>

          <div className="pt-2">
            <button
              onClick={onBack}
              className="w-full py-3 rounded-2xl bg-[#232823] hover:bg-[#2D322D] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D322D] text-xs font-bold transition-colors flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Deck Overview</span>
            </button>
          </div>
        </div>

        {/* Edit Modal from Completion Screen */}
        {showManageModal && renderManageModal()}
      </motion.div>
    );
  }

  // RENDER EDIT / MANAGE MODAL HELPER
  function renderManageModal() {
    const filteredEditing = editingCards.filter(
      (c) =>
        c.question.toLowerCase().includes(manageSearchQuery.toLowerCase()) ||
        c.answer.toLowerCase().includes(manageSearchQuery.toLowerCase())
    );

    return (
      <AnimatePresence>
        <div className="fixed inset-0 z-50 bg-[#0F110F]/80 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 15 }}
            transition={{ duration: 0.2 }}
            className="bg-[#161916] border border-[#2D322D] rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
          >
            {/* Modal Top Header */}
            <div className="p-5 border-b border-[#2D322D] flex items-center justify-between bg-[#111311]">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-[#8BA888]" />
                <div>
                  <h3 className="text-base font-bold text-[#E8EAE8]">
                    Manage Deck Flashcards
                  </h3>
                  <p className="text-[11px] text-[#A8AAA8]">
                    Edit question & answer content or add new cards ({editingCards.length} total)
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowManageModal(false)}
                className="p-1.5 rounded-xl bg-[#232823] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D322D] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Controls Bar */}
            <div className="p-4 border-b border-[#2D322D] bg-[#161916] flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#A8AAA8]" />
                <input
                  type="text"
                  placeholder="Search cards in this deck..."
                  value={manageSearchQuery}
                  onChange={(e) => setManageSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#0F110F] border border-[#2D322D] text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                />
              </div>

              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="px-3.5 py-2 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddForm ? 'Cancel Add' : 'Add New Flashcard'}</span>
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
              {/* Add New Flashcard Form */}
              {showAddForm && (
                <form
                  onSubmit={handleAddNewCard}
                  className="p-4 rounded-2xl bg-[#0F110F] border border-[#3E4A3E] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#8BA888]">New Flashcard</span>
                    <span className="text-[10px] text-[#A8AAA8]">Will be added to deck</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#A8AAA8] mb-1">
                      Front Question / Prompt *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={newQuestion}
                      onChange={(e) => setNewQuestion(e.target.value)}
                      placeholder="e.g., What is Newton's Second Law of Motion?"
                      className="w-full p-2.5 rounded-xl bg-[#161916] border border-[#2D322D] text-xs text-[#E8EAE8] focus:outline-none focus:border-[#8BA888]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#A8AAA8] mb-1">
                      Back Answer *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={newAnswer}
                      onChange={(e) => setNewAnswer(e.target.value)}
                      placeholder="e.g., Force equals mass times acceleration (F = m * a)."
                      className="w-full p-2.5 rounded-xl bg-[#161916] border border-[#2D322D] text-xs text-[#E8EAE8] focus:outline-none focus:border-[#8BA888]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#A8AAA8] mb-1">
                      Explanation (Optional)
                    </label>
                    <input
                      type="text"
                      value={newExplanation}
                      onChange={(e) => setNewExplanation(e.target.value)}
                      placeholder="Additional context or memory trick"
                      className="w-full p-2 rounded-xl bg-[#161916] border border-[#2D322D] text-xs text-[#E8EAE8] focus:outline-none focus:border-[#8BA888]"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3 py-1.5 rounded-xl bg-[#232823] text-xs text-[#A8AAA8] hover:text-[#E8EAE8]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-[#8BA888] text-[#0F110F] text-xs font-bold hover:bg-[#A1BF9E]"
                    >
                      Add Card
                    </button>
                  </div>
                </form>
              )}

              {/* Cards Editor List */}
              {filteredEditing.length === 0 ? (
                <p className="text-center py-8 text-xs text-[#A8AAA8]">
                  No cards found matching search query.
                </p>
              ) : (
                filteredEditing.map((card, idx) => {
                  const cardRealIndex = editingCards.findIndex((c) => c.id === card.id);

                  return (
                    <div
                      key={card.id || idx}
                      className="p-4 rounded-2xl bg-[#0F110F] border border-[#2D322D] space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs border-b border-[#2D322D] pb-2">
                        <span className="font-bold text-[#8BA888]">Card #{cardRealIndex + 1}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-[#A8AAA8]">
                            Mastery: {card.masteryLevel || 50}%
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteCardInModal(card.id)}
                            className="p-1 rounded-lg bg-[#2D1A1A] text-[#E8A8A8] border border-[#5A2828] hover:bg-[#3D1A1A] transition-colors"
                            title="Delete card"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Question Field */}
                      <div>
                        <label className="block text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider mb-1">
                          Question / Prompt
                        </label>
                        <textarea
                          rows={2}
                          value={card.question}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingCards((prev) =>
                              prev.map((c) => (c.id === card.id ? { ...c, question: val } : c))
                            );
                          }}
                          className="w-full p-2.5 rounded-xl bg-[#161916] border border-[#2D322D] text-xs text-[#E8EAE8] focus:outline-none focus:border-[#8BA888]"
                        />
                      </div>

                      {/* Answer Field */}
                      <div>
                        <label className="block text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider mb-1">
                          Answer
                        </label>
                        <textarea
                          rows={2}
                          value={card.answer}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingCards((prev) =>
                              prev.map((c) => (c.id === card.id ? { ...c, answer: val } : c))
                            );
                          }}
                          className="w-full p-2.5 rounded-xl bg-[#161916] border border-[#2D322D] text-xs text-[#8BA888] font-semibold focus:outline-none focus:border-[#8BA888]"
                        />
                      </div>

                      {/* Explanation Field */}
                      <div>
                        <label className="block text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider mb-1">
                          Explanation (Optional)
                        </label>
                        <input
                          type="text"
                          value={card.explanation || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingCards((prev) =>
                              prev.map((c) => (c.id === card.id ? { ...c, explanation: val } : c))
                            );
                          }}
                          className="w-full p-2 rounded-xl bg-[#161916] border border-[#2D322D] text-xs text-[#E8EAE8] focus:outline-none focus:border-[#8BA888]"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Bottom Save Bar */}
            <div className="p-4 border-t border-[#2D322D] bg-[#111311] flex items-center justify-between">
              <span className="text-xs text-[#A8AAA8]">
                {editingCards.length} flashcard{editingCards.length !== 1 ? 's' : ''} in list
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowManageModal(false)}
                  className="px-4 py-2 rounded-xl bg-[#232823] hover:bg-[#2D382D] text-xs text-[#E8EAE8] border border-[#3E4A3E] font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEditedCards}
                  className="px-5 py-2 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-bold transition-colors flex items-center gap-1.5 shadow-lg"
                >
                  <Check className="w-4 h-4" />
                  <span>Save All Changes</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </AnimatePresence>
    );
  }

  // RENDER MAIN ACTIVE FLASHCARD REVIEW VIEW
  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Top Navigation & Controls Header */}
      <div className="flex items-center justify-between gap-3">
        <motion.button
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Deck</span>
        </motion.button>

        <div className="text-center hidden sm:block">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#8BA888]">
            Active Recall Flashcards
          </span>
          <h2 className="text-sm font-bold text-[#E8EAE8] line-clamp-1">{deckTitle}</h2>
        </div>

        <div className="flex items-center gap-2">
          {/* Top-Right Edit / Manage Cards Tiny Button */}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setEditingCards(cards);
              setShowManageModal(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#232823] hover:bg-[#2D382D] border border-[#3E4A3E] text-[#E8EAE8] text-xs font-semibold transition-colors"
            title="Manage and edit flashcard questions & answers"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#8BA888]" />
            <span className="hidden sm:inline">Manage Deck ({cards.length})</span>
            <span className="sm:hidden">Edit ({cards.length})</span>
          </motion.button>

          <span className="text-xs font-medium text-[#A8AAA8] bg-[#161916] border border-[#2D322D] px-2.5 py-1 rounded-xl font-mono">
            {currentIndex + 1} / {cards.length}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-[#0F110F] rounded-full h-1.5 overflow-hidden border border-[#2D322D]">
        <motion.div
          className="bg-[#8BA888] h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        />
      </div>

      {/* FIXED-HEIGHT NON-SHAKING 3D FLIP CARD STAGE */}
      <div className="relative w-full h-[400px] sm:h-[440px] perspective-1000 my-6">
        <div
          onClick={handleFlip}
          className="relative w-full h-full cursor-pointer transition-transform duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] preserve-3d"
          style={{
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* FRONT FACE (QUESTION) */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl bg-[#0F110F] border border-[#2D322D] p-8 sm:p-10 flex flex-col justify-between shadow-xl hover:border-[#3E4A3E] transition-all"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            {/* Front Header */}
            <div className="flex items-center justify-between border-b border-[#2D322D]/50 pb-4 text-xs text-[#A8AAA8]">
              <span className="flex items-center gap-2 font-bold text-[#A8AAA8] uppercase tracking-widest text-[10px]">
                <Sparkles className="w-3.5 h-3.5 text-[#8BA888]" />
                PROMPT
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSpeak}
                  title="Read question aloud"
                  className={`p-2 rounded-xl bg-[#161916] border border-[#2D322D] hover:bg-[#1C201C] text-[#A8AAA8] transition-colors ${
                    isSpeaking ? 'text-[#8BA888] animate-pulse border-[#8BA888]' : ''
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Front Content */}
            <div className="my-auto py-6 overflow-y-auto custom-scrollbar flex flex-col justify-center space-y-4 text-center">
              <h3 className="text-2xl sm:text-3xl font-serif text-[#E8EAE8] leading-tight">
                {currentCard.question}
              </h3>
              <div className="mx-auto w-full max-w-lg text-left">
                <MathCodeRenderer
                  mathFormula={currentCard.mathFormula}
                  codeSnippet={currentCard.codeSnippet}
                  codeLanguage={currentCard.codeLanguage}
                />
              </div>
            </div>

            {/* Front Footer */}
            <div className="flex items-center justify-between pt-4 text-[11px] text-[#737873] font-medium tracking-wide">
              <span className="capitalize text-[#8BA888] flex items-center gap-1.5"><Layers className="w-3.5 h-3.5"/> Difficulty: {currentCard.difficulty}</span>
              <div className="flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5" />
                <span>Tap to reveal</span>
              </div>
            </div>
          </div>

          {/* BACK FACE (ANSWER & EXPLANATION) */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl bg-gradient-to-br from-[#161916] to-[#1C201C] border border-[#8BA888]/30 p-8 sm:p-10 flex flex-col justify-between shadow-2xl transition-all"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            {/* Back Header */}
            <div className="flex items-center justify-between border-b border-[#2D322D]/50 pb-4 text-xs text-[#A8AAA8]">
              <span className="flex items-center gap-2 font-bold text-[#8BA888] uppercase tracking-widest text-[10px]">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#8BA888]" />
                SYNTHESIS
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSpeak}
                  title="Read answer aloud"
                  className={`p-2 rounded-xl bg-[#0F110F] border border-[#2D322D] hover:bg-[#1C201C] text-[#A8AAA8] transition-colors ${
                    isSpeaking ? 'text-[#8BA888] animate-pulse border-[#8BA888]' : ''
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Back Content */}
            <div className="my-auto py-6 overflow-y-auto custom-scrollbar flex flex-col justify-center space-y-4">
              <div className="text-xl sm:text-2xl font-serif text-[#E8EAE8] leading-tight text-center">
                {currentCard.answer}
              </div>
              {currentCard.explanation && (
                <p className="text-sm text-[#A8AAA8] bg-[#0F110F]/50 p-4 rounded-xl border border-[#2D322D]/50 leading-relaxed max-w-lg mx-auto w-full">
                  <span className="font-semibold text-[#8BA888]">Elaboration: </span>
                  {currentCard.explanation}
                </p>
              )}
              <div className="mx-auto w-full max-w-lg">
                <MathCodeRenderer
                  mathFormula={currentCard.mathFormula}
                  codeSnippet={currentCard.codeSnippet}
                  codeLanguage={currentCard.codeLanguage}
                />
              </div>
            </div>

            {/* Back Footer */}
            <div className="flex items-center justify-between pt-4 text-[11px] text-[#737873] font-medium tracking-wide">
              <span className="text-[#8BA888]">Evaluate recall</span>
              <div className="flex items-center gap-1.5">
                <RotateCw className="w-3.5 h-3.5" />
                <span>Tap to flip</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Difficulty Rating Buttons or Flip Controls */}
      <AnimatePresence mode="wait">
        {isFlipped ? (
          <motion.div
            key="flipped-controls"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-3 gap-3"
          >
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleRateDifficulty('hard')}
              className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-[#38332D] border border-[#C0A080]/30 text-[#C0A080] hover:bg-[#483F35] transition-colors shadow-md"
            >
              <span className="text-sm font-extrabold">Hard</span>
              <span className="text-[10px] opacity-80">Review again soon</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleRateDifficulty('good')}
              className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-[#232823] border border-[#2D322D] text-[#E8EAE8] hover:bg-[#2D382D] transition-colors shadow-md"
            >
              <span className="text-sm font-extrabold">Good</span>
              <span className="text-[10px] opacity-80">Standard interval</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleRateDifficulty('easy')}
              className="flex flex-col items-center justify-center p-3.5 rounded-2xl bg-[#232823] border border-[#3E4A3E] text-[#8BA888] hover:bg-[#2D382D] transition-colors shadow-md"
            >
              <span className="text-sm font-extrabold">Easy</span>
              <span className="text-[10px] opacity-80">Mastered (+20%)</span>
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            key="unflipped-controls"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="flex justify-between items-center px-2"
          >
            <motion.button
              whileHover={{ x: -2 }}
              whileTap={{ scale: 0.95 }}
              disabled={currentIndex === 0}
              onClick={() => {
                setCurrentIndex(currentIndex - 1);
                setIsFlipped(false);
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#A8AAA8] hover:text-[#E8EAE8] disabled:opacity-30 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleFlip}
              className="px-6 py-2.5 rounded-2xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-extrabold shadow-lg shadow-black/20 transition-all flex items-center gap-1.5"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Reveal Answer</span>
            </motion.button>

            <motion.button
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                if (currentIndex < cards.length - 1) {
                  setCurrentIndex(currentIndex + 1);
                  setIsFlipped(false);
                } else {
                  setIsCompleted(true);
                  if (!xpAwarded && onAwardXp) {
                    onAwardXp(50, 'Completed Flashcard Deck');
                    setXpAwarded(true);
                  }
                }
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors"
            >
              <span>{currentIndex === cards.length - 1 ? 'Finish Deck' : 'Next'}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Modal Callout if triggered */}
      {showManageModal && renderManageModal()}
    </div>
  );
};
