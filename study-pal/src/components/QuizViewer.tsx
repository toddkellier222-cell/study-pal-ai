import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { QuizQuestion } from '../types';
import { MathCodeRenderer } from './MathCodeRenderer';
import { HelpCircle, CheckCircle, XCircle, Trophy, ArrowRight, ArrowLeft, RefreshCw, Sparkles } from 'lucide-react';

interface Props {
  questions: QuizQuestion[];
  deckTitle: string;
  onFinishQuiz: (scorePercent: number) => void;
  onBack: () => void;
}

export const QuizViewer: React.FC<Props> = ({
  questions,
  deckTitle,
  onFinishQuiz,
  onBack,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [scoreCount, setScoreCount] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  if (!questions || questions.length === 0) {
    return (
      <div className="p-8 text-center max-w-md mx-auto my-12 bg-[#161916] rounded-2xl border border-[#2D322D]">
        <HelpCircle className="w-12 h-12 text-[#8BA888] mx-auto mb-3" />
        <h3 className="text-lg font-bold text-[#E8EAE8]">No Quiz Questions Available</h3>
        <p className="text-xs text-[#A8AAA8] mt-1 mb-4">Generate quiz questions using AI Studio.</p>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[#232823] text-[#E8EAE8] hover:bg-[#2D382D] text-xs font-semibold"
        >
          Return to Deck
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];

  const handleSelectOption = (optId: string) => {
    if (isAnswerSubmitted) return;
    setSelectedOptionId(optId);
  };

  const handleSubmitAnswer = () => {
    if (!selectedOptionId || isAnswerSubmitted) return;
    setIsAnswerSubmitted(true);

    const isCorrect = currentQ.options.find((o) => o.id === selectedOptionId)?.isCorrect;
    if (isCorrect) {
      setScoreCount((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    setSelectedOptionId(null);
    setIsAnswerSubmitted(false);
    setShowHint(false);

    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
      const percent = Math.round((scoreCount / questions.length) * 100);
      onFinishQuiz(percent);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setIsAnswerSubmitted(false);
    setShowHint(false);
    setScoreCount(0);
    setIsCompleted(false);
  };

  if (isCompleted) {
    const finalScore = Math.round((scoreCount / questions.length) * 100);
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-md mx-auto my-8 p-8 bg-[#161916] border border-[#2D322D] rounded-2xl text-center space-y-6 shadow-2xl"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 200, damping: 15 }}
          className="w-16 h-16 rounded-full bg-[#232823] text-[#8BA888] border border-[#3E4A3E] flex items-center justify-center mx-auto shadow-inner"
        >
          <Trophy className="w-8 h-8" />
        </motion.div>
        <div>
          <span className="text-xs font-semibold text-[#8BA888] uppercase tracking-wider">Quiz Complete</span>
          <h2 className="text-2xl font-extrabold text-[#E8EAE8] mt-1">{deckTitle}</h2>
          <p className="text-xs text-[#A8AAA8] mt-1">Here is how you performed on this session</p>
        </div>

        <div className="p-6 rounded-2xl bg-[#0F110F] border border-[#2D322D] space-y-2">
          <div className="text-4xl font-extrabold text-[#8BA888]">
            {finalScore}%
          </div>
          <div className="text-xs text-[#A8AAA8] font-medium">
            Score: {scoreCount} / {questions.length} Questions Correct
          </div>
        </div>

        <div className="flex gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleRestart}
            className="flex-1 py-2.5 rounded-xl bg-[#232823] hover:bg-[#2D382D] text-[#E8EAE8] text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Quiz
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={onBack}
            className="flex-1 py-2.5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-bold shadow-lg shadow-black/20"
          >
            Back to Deck
          </motion.button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <motion.button
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.95 }}
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </motion.button>
        <span className="text-xs font-semibold text-[#8BA888] uppercase tracking-wider">
          Interactive Quiz • Q{currentIndex + 1} of {questions.length}
        </span>
        <div className="text-xs font-mono text-[#A8AAA8]">Score: {scoreCount}</div>
      </div>

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="p-6 sm:p-8 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-5 shadow-xl"
        >
          <h3 className="text-base sm:text-lg font-bold text-[#E8EAE8] leading-snug">
            {currentQ.prompt}
          </h3>

          <MathCodeRenderer
            mathFormula={currentQ.mathLatex}
            codeSnippet={currentQ.codeBlock}
            codeLanguage={currentQ.codeLanguage}
          />

          {/* Hint toggle */}
          {currentQ.hint && (
            <div>
              <button
                onClick={() => setShowHint(!showHint)}
                className="text-xs font-medium text-[#C0A080] hover:text-[#D4B89C] flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showHint ? 'Hide Hint' : 'Show Hint'}</span>
              </button>
              <AnimatePresence>
                {showHint && (
                  <motion.p
                    initial={{ opacity: 0, y: -5, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -5, height: 0 }}
                    className="mt-2 p-3 rounded-xl bg-[#38332D] border border-[#C0A080]/30 text-xs text-[#C0A080] overflow-hidden"
                  >
                    {currentQ.hint}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Options list */}
          <div className="space-y-2.5 pt-2">
            {currentQ.options.map((opt, idx) => {
              const isSelected = selectedOptionId === opt.id;
              let btnStyle =
                'bg-[#0F110F] border-[#2D322D] text-[#E8EAE8] hover:border-[#3E4A3E] hover:bg-[#1A201A]';

              if (isSelected && !isAnswerSubmitted) {
                btnStyle = 'bg-[#232823] border-[#8BA888] text-[#E8EAE8] shadow-md';
              } else if (isAnswerSubmitted) {
                if (opt.isCorrect) {
                  btnStyle = 'bg-[#232823] border-[#8BA888] text-[#8BA888]';
                } else if (isSelected && !opt.isCorrect) {
                  btnStyle = 'bg-[#38332D] border-[#C0A080] text-[#C0A080]';
                }
              }

              return (
                <motion.button
                  key={opt.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 + 0.1 }}
                  whileHover={{ scale: 1.01, x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => handleSelectOption(opt.id)}
                  className={`w-full text-left p-4 rounded-xl border text-xs sm:text-sm font-medium transition-colors flex items-center justify-between ${btnStyle}`}
                >
                  <span>{opt.text}</span>
                  {isAnswerSubmitted && opt.isCorrect && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <CheckCircle className="w-4 h-4 text-[#8BA888] shrink-0" />
                    </motion.div>
                  )}
                  {isAnswerSubmitted && isSelected && !opt.isCorrect && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <XCircle className="w-4 h-4 text-[#C0A080] shrink-0" />
                    </motion.div>
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* Explanation Banner */}
          <AnimatePresence>
            {isAnswerSubmitted && currentQ.explanation && (
              <motion.div
                initial={{ opacity: 0, y: 10, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="p-4 rounded-2xl bg-[#0F110F] border border-[#2D322D] space-y-1 overflow-hidden"
              >
                <span className="text-xs font-bold text-[#8BA888] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#8BA888]" />
                  Step-by-Step Explanation
                </span>
                <p className="text-xs text-[#A8AAA8] leading-relaxed">{currentQ.explanation}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit or Next Action */}
          <div className="pt-2 flex justify-end">
            {!isAnswerSubmitted ? (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                disabled={!selectedOptionId}
                onClick={handleSubmitAnswer}
                className="px-6 py-2.5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] disabled:opacity-40 text-[#0F110F] text-xs font-bold shadow-lg shadow-black/20 transition-all"
              >
                Check Answer
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleNextQuestion}
                className="px-6 py-2.5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-bold shadow-lg shadow-black/20 flex items-center gap-1.5 transition-all"
              >
                <span>{currentIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
