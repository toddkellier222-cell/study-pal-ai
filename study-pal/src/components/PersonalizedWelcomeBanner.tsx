import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, StudyDeck, StudySummary } from '../types';
import {
  Sparkles,
  Calendar,
  Clock,
  Flame,
  ArrowRight,
  Play,
  Layers,
  Edit3,
  CheckCircle2,
  BookOpen,
  Trophy,
  Target,
  X,
  MessageSquare,
  Zap,
  Star,
  Compass,
  Crown,
  Award,
  ShieldCheck,
} from 'lucide-react';

interface Props {
  userProfile: UserProfile;
  onUpdateProfile: (updated: UserProfile) => void;
  decks: StudyDeck[];
  summariesMap?: Record<string, StudySummary>;
  onSelectDeck: (deckId: string) => void;
  onOpenGenerator: () => void;
  onOpenCoach: () => void;
  isDarkMode?: boolean;
}

export const PersonalizedWelcomeBanner: React.FC<Props> = ({
  userProfile,
  onUpdateProfile,
  decks,
  summariesMap,
  onSelectDeck,
  onOpenGenerator,
  onOpenCoach,
  isDarkMode = true,
}) => {
  const [isEditingExam, setIsEditingExam] = useState(false);

  // Find today's recommended deck to study
  // Prefer lowest mastery deck or recently created
  const todayRecommendedDeck = decks.length > 0
    ? [...decks].sort((a, b) => (a.masteryProgress - b.masteryProgress) || (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()))[0]
    : null;

  // Look up active summary in summariesMap
  const activeSummary = todayRecommendedDeck ? summariesMap?.[todayRecommendedDeck.id] : undefined;
  const activeSchedule = activeSummary?.schedule || (Object.values(summariesMap || {}) as StudySummary[]).find(s => s.schedule && s.schedule.length > 0)?.schedule;

  // Count remaining incomplete days in active study set schedule
  const scheduleRemainingDays = React.useMemo(() => {
    if (activeSchedule && activeSchedule.length > 0) {
      const incompleteCount = activeSchedule.filter((item) => !item.isCompleted).length;
      return Math.max(1, incompleteCount);
    }
    return 7; // Default 7 days if no schedule found
  }, [activeSchedule]);

  // Default target exam date setup derived directly from actual study set schedule
  const getDefaultExamDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + scheduleRemainingDays);
    return d.toISOString().split('T')[0];
  };

  const hasDecks = decks.length > 0;
  const examTitle = userProfile.targetExamTitle || (todayRecommendedDeck ? `${todayRecommendedDeck.title} Exam` : 'Upcoming Midterm Exam');
  const examDateStr = userProfile.targetExamDate || getDefaultExamDate();
  const examTimeStr = userProfile.targetExamTime || '09:00';

  const [inputExamTitle, setInputExamTitle] = useState(examTitle);
  const [inputExamDate, setInputExamDate] = useState(examDateStr);
  const [inputExamTime, setInputExamTime] = useState(examTimeStr);

  React.useEffect(() => {
    setInputExamTitle(userProfile.targetExamTitle || (todayRecommendedDeck ? `${todayRecommendedDeck.title} Exam` : 'Upcoming Midterm Exam'));
    setInputExamDate(userProfile.targetExamDate || getDefaultExamDate());
    setInputExamTime(userProfile.targetExamTime || '09:00');
  }, [userProfile.targetExamTitle, userProfile.targetExamDate, userProfile.targetExamTime, todayRecommendedDeck?.title, scheduleRemainingDays]);

  // Calculate live time remaining until target date & time
  const calculateTimeRemaining = (targetDateStr?: string, targetTimeStr?: string) => {
    if (!targetDateStr) {
      return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: false, isToday: false };
    }

    const now = new Date();

    // Parse clean date part (YYYY-MM-DD)
    const cleanDateStr = targetDateStr.includes('T') ? targetDateStr.split('T')[0] : targetDateStr;
    const parts = cleanDateStr.split('-').map((p) => parseInt(p, 10));

    let targetDate: Date;
    if (parts.length === 3 && !parts.some(isNaN)) {
      let hours = 23;
      let minutes = 59;
      let seconds = 59;
      if (targetTimeStr && targetTimeStr.trim()) {
        const timeParts = targetTimeStr.split(':').map((p) => parseInt(p, 10));
        if (timeParts.length >= 2 && !timeParts.some(isNaN)) {
          hours = timeParts[0];
          minutes = timeParts[1];
          seconds = 0;
        }
      }
      targetDate = new Date(parts[0], parts[1] - 1, parts[2], hours, minutes, seconds, 999);
    } else {
      targetDate = new Date(targetDateStr);
    }

    if (isNaN(targetDate.getTime())) {
      return { totalMs: 0, days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: false, isToday: false };
    }

    const diffMs = targetDate.getTime() - now.getTime();

    const isSameCalendarDay =
      now.getFullYear() === targetDate.getFullYear() &&
      now.getMonth() === targetDate.getMonth() &&
      now.getDate() === targetDate.getDate();

    if (diffMs <= 0 && !isSameCalendarDay) {
      return { totalMs: diffMs, days: 0, hours: 0, minutes: 0, seconds: 0, isPassed: true, isToday: false };
    }

    const totalSecs = Math.max(0, Math.floor(diffMs / 1000));
    const days = Math.floor(totalSecs / (3600 * 24));
    const hours = Math.floor((totalSecs % (3600 * 24)) / 3600);
    const minutes = Math.floor((totalSecs % 3600) / 60);
    const seconds = totalSecs % 60;

    return {
      totalMs: diffMs,
      days,
      hours,
      minutes,
      seconds,
      isPassed: false,
      isToday: isSameCalendarDay || (days === 0 && diffMs > 0),
    };
  };

  const [timeRemaining, setTimeRemaining] = useState(() =>
    calculateTimeRemaining(examDateStr, examTimeStr)
  );

  React.useEffect(() => {
    const updateTime = () => {
      setTimeRemaining(calculateTimeRemaining(examDateStr, examTimeStr));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [examDateStr, examTimeStr]);

  const handleSaveExamPlanner = (e: React.FormEvent) => {
    e.preventDefault();
    const updated: UserProfile = {
      ...userProfile,
      targetExamTitle: inputExamTitle.trim() || 'Upcoming Midterm Exam',
      targetExamDate: inputExamDate || getDefaultExamDate(),
      targetExamTime: inputExamTime || '09:00',
    };
    onUpdateProfile(updated);
    setIsEditingExam(false);
  };

  // Dynamic coaching message based on remaining time
  const getEncouragementText = () => {
    if (timeRemaining.isPassed) {
      return 'Your target exam date has passed! Click "Edit Target" above to set your next test date and keep your study roadmap active.';
    }
    if (timeRemaining.isToday) {
      return 'Today is test day! Take a deep breath, review key high-yield terms, and enter your exam with calm confidence.';
    }
    if (timeRemaining.days === 0) {
      return `Exam is in ${timeRemaining.hours}h ${timeRemaining.minutes}m! Review high-yield notes and focus on core definitions.`;
    }
    if (timeRemaining.days === 1) {
      return 'Tomorrow is test day! Do a quick active recall practice tonight and get a good night of rest.';
    }
    if (timeRemaining.days <= 3) {
      return `Only ${timeRemaining.days} days remaining! Prioritize your weakest flashcards and practice quizzes today.`;
    }
    if (timeRemaining.days <= 7) {
      return `You have ${timeRemaining.days} days until your test. 15 minutes of spaced practice today will build effortless memory recall.`;
    }
    return `You have ${timeRemaining.days} days until your test. Staying consistent with daily micro-learning ensures confidence on exam day.`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="rounded-3xl bg-gradient-to-br from-[#162018] via-[#121913] to-[#0D120E] border border-[#2B402D] p-6 sm:p-10 shadow-2xl relative overflow-hidden space-y-8"
    >
      {/* Background Soft Natural Green Slow Fluid Mesh Animations */}
      <motion.div
        animate={{
          x: [0, 50, -40, 0],
          y: [0, -40, 30, 0],
          scale: [1, 1.2, 0.9, 1],
          rotate: [0, 20, -15, 0],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-0 right-0 w-[30rem] h-[30rem] bg-gradient-to-br from-[#8BA888]/20 via-[#6E936B]/15 to-transparent rounded-full blur-3xl pointer-events-none -translate-y-1/3 translate-x-1/3"
      />
      <motion.div
        animate={{
          x: [0, -45, 35, 0],
          y: [0, 35, -45, 0],
          scale: [1, 0.85, 1.25, 1],
          rotate: [0, -25, 15, 0],
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute bottom-0 left-0 w-[32rem] h-[32rem] bg-gradient-to-tr from-[#2E5232]/30 via-[#3B6341]/20 to-transparent rounded-full blur-3xl pointer-events-none translate-y-1/3 -translate-x-1/3"
      />
      <motion.div
        animate={{
          x: [-30, 40, -20, -30],
          y: [20, -30, 40, 20],
          opacity: [0.3, 0.6, 0.3],
          scale: [0.9, 1.15, 0.95, 0.9],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="absolute top-1/2 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[24rem] h-[24rem] bg-gradient-to-r from-[#A1BF9E]/15 via-[#8BA888]/10 to-transparent rounded-full blur-3xl pointer-events-none"
      />

      {/* TOP HEADER: Personalized Welcome Greeting */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10 border-b border-[#233825] pb-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="px-3 py-1 rounded-full bg-[#1C2C1E] text-[#A1BF9E] border border-[#2D4530] text-xs font-bold flex items-center gap-1.5 shadow-sm">
              <Crown className="w-3.5 h-3.5 text-[#C0A080]" />
              Premium Plan
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#E8EAE8] tracking-tight">
            Welcome back,{' '}
            <span className="text-[#A1BF9E] italic font-serif">
              {userProfile.name}
            </span>
            ! 👋
          </h1>
          <p className="text-xs sm:text-sm text-[#A8AAA8] font-medium leading-relaxed">
            Your daily study roadmap is synthesized and ready. Let’s make real progress on your target topics today.
          </p>
        </div>

        {/* Quick Stats Pill */}
        <div className="flex items-center gap-3.5 bg-[#141F15] border border-[#233B26] p-3.5 sm:p-4 rounded-2xl shrink-0 self-start md:self-center shadow-lg">
          <div className="w-10 h-10 rounded-xl bg-[#1D3320] text-[#A1BF9E] border border-[#2E5232] flex items-center justify-center font-black shadow-inner">
            <Trophy className="w-5 h-5 text-[#A1BF9E]" />
          </div>
          <div>
            <div className="text-[10px] text-[#8BA888] font-black uppercase tracking-wider">Study Workspace</div>
            <div className="text-xs font-bold text-[#E8EAE8]">
              {decks.length} {decks.length === 1 ? 'Deck' : 'Decks'} in Library
            </div>
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION: Today's Focus Shortcut + Exam Countdown Planner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10">
        {/* CARD 1: Today's Focus Study Task Shortcut (7 Cols) */}
        <div className="lg:col-span-7 rounded-2xl bg-gradient-to-br from-[#162218] via-[#121C14] to-[#0D150E] border border-[#283E2A] hover:border-[#8BA888]/80 p-5 sm:p-6 space-y-4 shadow-xl flex flex-col justify-between relative overflow-hidden group transition-all">
          {/* Subtle Card Glow */}
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-[#8BA888]/10 rounded-full blur-2xl pointer-events-none group-hover:bg-[#8BA888]/20 transition-all" />

          <div className="space-y-3 relative z-10">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#1E3020] text-[#A1BF9E] text-xs font-black border border-[#304E34] flex items-center gap-1.5 shadow-sm">
                <Zap className="w-3.5 h-3.5 text-[#C0A080] fill-current" />
                Today's Recommended Study Focus
              </span>
              <span className="text-[10px] text-[#8BA888] font-mono">Coach Pick</span>
            </div>

            {todayRecommendedDeck ? (
              <div className="space-y-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#E8EAE8] group-hover:text-[#A1BF9E] transition-colors line-clamp-1">
                  {todayRecommendedDeck.title}
                </h2>
                <p className="text-xs text-[#A8AAA8] line-clamp-2 leading-relaxed">
                  {todayRecommendedDeck.description || `Master ${todayRecommendedDeck.topic} through active recall flashcards and practice questions.`}
                </p>

                {/* Mastery progress bar */}
                <div className="pt-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#8BA888]">Mastery Progress</span>
                    <span className="text-[#A1BF9E] font-mono">{todayRecommendedDeck.masteryProgress || 0}%</span>
                  </div>
                  <div className="h-2 w-full bg-[#18261A] rounded-full overflow-hidden border border-[#263D2A]">
                    <div
                      className="h-full bg-gradient-to-r from-[#6E936B] via-[#8BA888] to-[#A1BF9E] rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(8, todayRecommendedDeck.masteryProgress || 0)}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-2 space-y-1">
                <h2 className="text-base font-bold text-[#E8EAE8]">
                  No Study Decks in Your Library Yet
                </h2>
                <p className="text-xs text-[#A8AAA8]">
                  Synthesize your first study deck from your course notes or exam topics!
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex flex-wrap items-center gap-3 border-t border-[#213523] relative z-10">
            {todayRecommendedDeck ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectDeck(todayRecommendedDeck.id)}
                className="flex-1 min-w-[200px] py-3 px-5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-extrabold shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Today's Session: {todayRecommendedDeck.title.slice(0, 22)}...</span>
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={onOpenGenerator}
                className="flex-1 py-3 px-5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-extrabold shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>Synthesize First Study Deck</span>
              </motion.button>
            )}

            <button
              onClick={onOpenCoach}
              className="py-3 px-4 rounded-xl bg-[#19271A] hover:bg-[#223524] text-[#E8EAE8] text-xs font-bold border border-[#2B422D] transition-all flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#A1BF9E]" />
              <span>Ask AI Coach</span>
            </button>
          </div>
        </div>

        {/* CARD 2: Interactive Exam Countdown Planner (5 Cols) */}
        <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-[#182119] via-[#121B13] to-[#0D140E] border border-[#293E2B] hover:border-[#8BA888]/80 p-5 sm:p-6 space-y-4 shadow-xl flex flex-col justify-between relative overflow-hidden group transition-all">
          {/* Subtle Card Glow */}
          <div className="absolute -top-12 -right-12 w-40 h-40 bg-[#8BA888]/10 rounded-full blur-2xl pointer-events-none group-hover:bg-[#8BA888]/20 transition-all" />

          <div className="space-y-3 relative z-10">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-lg bg-[#1D3020] text-[#A1BF9E] text-xs font-black border border-[#2F4E33] flex items-center gap-1.5 shadow-sm">
                <Calendar className="w-3.5 h-3.5 text-[#8BA888]" />
                Exam Countdown Planner
              </span>

              <button
                onClick={() => {
                  setInputExamTitle(userProfile.targetExamTitle || (todayRecommendedDeck ? `${todayRecommendedDeck.title} Exam` : 'Upcoming Midterm Exam'));
                  setInputExamDate(userProfile.targetExamDate || getDefaultExamDate());
                  setInputExamTime(userProfile.targetExamTime || '09:00');
                  setIsEditingExam(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-[#162418] hover:bg-[#203322] text-[#A8AAA8] hover:text-[#E8EAE8] text-[11px] font-bold border border-[#2A402B] transition-all flex items-center gap-1 cursor-pointer"
                title="Edit Target Exam Date & Name"
              >
                <Edit3 className="w-3 h-3 text-[#A1BF9E]" />
                <span>Edit Target</span>
              </button>
            </div>

            {/* Exam Name & Live Countdown Grid */}
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono text-[#8BA888] uppercase tracking-wider">Target Assessment</div>
                  <h3 className="text-base font-extrabold text-[#E8EAE8] line-clamp-1">{examTitle}</h3>
                </div>

                <div className={`px-2.5 py-1 rounded-lg border text-center shrink-0 shadow-sm flex items-center gap-1.5 ${
                  timeRemaining.isPassed
                    ? 'bg-[#3F1A1C] border-[#8A2B2E] text-[#F87171]'
                    : timeRemaining.days <= 2
                    ? 'bg-[#3F1A1C] border-[#8A2B2E] text-[#F87171]'
                    : timeRemaining.days <= 5
                    ? 'bg-[#3A2B15] border-[#735324] text-[#FBBF24]'
                    : 'bg-[#1D3321] border-[#315738] text-[#A1BF9E]'
                }`}>
                  <Clock className="w-3 h-3 animate-spin" style={{ animationDuration: '4s' }} />
                  <span className="text-xs font-black font-mono">
                    {timeRemaining.isPassed
                      ? 'PASSED'
                      : timeRemaining.isToday
                      ? 'TODAY'
                      : `${timeRemaining.days}d ${timeRemaining.hours}h`}
                  </span>
                </div>
              </div>

              {/* LIVE TICKING COUNTDOWN GRID */}
              <div className="grid grid-cols-4 gap-2 py-1">
                <div className="bg-[#0C150D] border border-[#233A26] rounded-xl p-2 text-center shadow-inner">
                  <div className="text-base sm:text-lg font-black font-mono text-[#4ADE80]">
                    {timeRemaining.isPassed ? '00' : String(timeRemaining.days).padStart(2, '0')}
                  </div>
                  <div className="text-[9px] font-extrabold uppercase text-[#8BA888] tracking-wider">Days</div>
                </div>
                <div className="bg-[#0C150D] border border-[#233A26] rounded-xl p-2 text-center shadow-inner">
                  <div className="text-base sm:text-lg font-black font-mono text-[#4ADE80]">
                    {timeRemaining.isPassed ? '00' : String(timeRemaining.hours).padStart(2, '0')}
                  </div>
                  <div className="text-[9px] font-extrabold uppercase text-[#8BA888] tracking-wider">Hours</div>
                </div>
                <div className="bg-[#0C150D] border border-[#233A26] rounded-xl p-2 text-center shadow-inner">
                  <div className="text-base sm:text-lg font-black font-mono text-[#4ADE80]">
                    {timeRemaining.isPassed ? '00' : String(timeRemaining.minutes).padStart(2, '0')}
                  </div>
                  <div className="text-[9px] font-extrabold uppercase text-[#8BA888] tracking-wider">Mins</div>
                </div>
                <div className="bg-[#0C150D] border border-[#233A26] rounded-xl p-2 text-center shadow-inner">
                  <div className="text-base sm:text-lg font-black font-mono text-[#82F5A8] transition-all">
                    {timeRemaining.isPassed ? '00' : String(timeRemaining.seconds).padStart(2, '0')}
                  </div>
                  <div className="text-[9px] font-extrabold uppercase text-[#8BA888] tracking-wider">Secs</div>
                </div>
              </div>

              {/* Dynamic Encouraging Study Prompt */}
              <div className="p-2.5 rounded-xl bg-[#0E1710] border border-[#213824] text-xs text-[#E8EAE8] space-y-1 leading-relaxed">
                <div className="font-extrabold text-[#A1BF9E] flex items-center gap-1 text-[10px] uppercase tracking-wider">
                  <Flame className="w-3 h-3 text-[#C0A080]" />
                  Study Coach Insights:
                </div>
                <p className="text-[11px] text-[#A8AAA8]">
                  {getEncouragementText()}
                </p>
              </div>
            </div>
          </div>

          {/* Quick Action Button for Exam Planner */}
          <div className="pt-3 border-t border-[#213523] relative z-10">
            <button
              onClick={() => {
                if (hasDecks && todayRecommendedDeck) {
                  onSelectDeck(todayRecommendedDeck.id);
                } else {
                  onOpenGenerator();
                }
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1B2B1D] hover:bg-[#253B28] text-[#A1BF9E] hover:text-[#E8EAE8] border border-[#2E4A32] text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Target className="w-3.5 h-3.5" />
              <span>{hasDecks ? 'Practice Target Questions Now' : 'Synthesize First Study Deck'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* EDIT EXAM PLANNER MODAL */}
      <AnimatePresence>
        {isEditingExam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsEditingExam(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#141E15] border border-[#2B452E] rounded-3xl p-6 space-y-5 shadow-2xl relative text-[#E8EAE8]"
            >
              <div className="flex items-center justify-between border-b border-[#233A26] pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#A1BF9E]" />
                  <h3 className="text-base font-extrabold text-[#E8EAE8]">
                    Set Target Exam & Date
                  </h3>
                </div>
                <button
                  onClick={() => setIsEditingExam(false)}
                  className="p-1.5 rounded-lg bg-[#1B2B1D] text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveExamPlanner} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#A1BF9E] uppercase tracking-wider">
                    Exam / Test Name
                  </label>
                  <input
                    type="text"
                    required
                    value={inputExamTitle}
                    onChange={(e) => setInputExamTitle(e.target.value)}
                    placeholder="e.g. Organic Chemistry Final Exam"
                    className="w-full px-4 py-2.5 rounded-xl bg-[#0D150E] border border-[#233A26] text-sm text-[#E8EAE8] focus:outline-none focus:border-[#A1BF9E] transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#A1BF9E] uppercase tracking-wider">
                      Exam Date
                    </label>
                    <input
                      type="date"
                      required
                      value={inputExamDate}
                      onChange={(e) => setInputExamDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D150E] border border-[#233A26] text-sm text-[#E8EAE8] focus:outline-none focus:border-[#A1BF9E] transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#A1BF9E] uppercase tracking-wider">
                      Exam Time
                    </label>
                    <input
                      type="time"
                      required
                      value={inputExamTime}
                      onChange={(e) => setInputExamTime(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-[#0D150E] border border-[#233A26] text-sm text-[#E8EAE8] focus:outline-none focus:border-[#A1BF9E] transition-colors"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditingExam(false)}
                    className="flex-1 py-2.5 rounded-xl bg-[#1B2B1D] hover:bg-[#253B28] text-[#A8AAA8] text-xs font-bold border border-[#2E4A32] transition-all"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-xs font-extrabold shadow-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save Exam Plan</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
