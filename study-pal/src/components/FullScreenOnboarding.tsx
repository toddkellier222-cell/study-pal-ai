import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, TopicCategory, StudyDeck, Flashcard, QuizQuestion, StudySummary, CoachScheduleItem } from '../types';
import {
  registerAccount,
  authenticateAccount,
  findAccountByEmail,
  generatePasswordResetCode,
  verifyAndResetPassword,
  migrateGuestDataToUser,
} from '../utils/storage';
import {
  Sparkles,
  Zap,
  Mail,
  Lock,
  User,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Clock,
  Bell,
  Cpu,
  FlaskConical,
  Laptop,
  Calculator,
  Dna,
  History,
  Brain,
  Pencil,
  FileText,
  Check,
  Smartphone,
  ShieldCheck,
  X,
  CreditCard,
  KeyRound,
  AlertCircle,
} from 'lucide-react';

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

const AppleIcon = () => (
  <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.32c.62-.75 1.04-1.8 0.92-2.85-.9.04-2 .6-2.65 1.36-.58.68-.99 1.74-.85 2.76 1.01.08 2.05-.52 2.58-1.27z" />
  </svg>
);

interface Props {
  onLoginSuccess: (profile: UserProfile, isNewRegistration?: boolean) => void;
  onDeckCreated: (
    newDeck: StudyDeck,
    cards: Flashcard[],
    quizzes: QuizQuestion[],
    summary?: StudySummary
  ) => void;
  isDarkMode?: boolean;
}

export type OnboardingStep =
  | 'hook'
  | 'subject_date'
  | 'grade_notes'
  | 'labor_illusion'
  | 'plan_summary'
  | 'push_preprompt'
  | 'create_account'
  | 'paywall_subscription';

export const FullScreenOnboarding: React.FC<Props> = ({
  onLoginSuccess,
  onDeckCreated,
}) => {
  const [currentStep, setCurrentStep] = useState<OnboardingStep>('hook');

  // Screen 2 & 3: Subject & Date
  const [selectedSubject, setSelectedSubject] = useState('Organic Chemistry');
  const [customSubjectText, setCustomSubjectText] = useState('');
  const [category, setCategory] = useState<TopicCategory>('Sciences');

  // Exam Date State: Drag Slider (Default) & Calendar
  const [examDays, setExamDays] = useState(14);
  const [dateViewMode, setDateViewMode] = useState<'drag' | 'calendar'>('drag');
  const [customExamDate, setCustomExamDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [calendarViewMonth, setCalendarViewMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const calculateDaysFromToday = (dateStr: string) => {
    const target = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(1, Math.min(30, diffDays));
  };

  const getComputedExamDate = () => {
    if (dateViewMode === 'calendar') return customExamDate;
    const d = new Date();
    d.setDate(d.getDate() + examDays);
    return d.toISOString().split('T')[0];
  };

  const effectiveExamDate = getComputedExamDate();



  const handlePrevMonth = () => {
    setCalendarViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCalendarViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const [targetGrade, setTargetGrade] = useState('A+');
  const [classNotes, setClassNotes] = useState('');

  // Labor Illusion Animation Step
  const [laborStepIndex, setLaborStepIndex] = useState(0);

  // Push notification toggle
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // Account Creation Step State
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [sentCode, setSentCode] = useState<string | null>(null);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [authStep, setAuthStep] = useState<'details' | 'verification'>('details');
  const [createdUserProfile, setCreatedUserProfile] = useState<UserProfile | null>(null);

  // Paywall Plan Selection State
  const [selectedPlanTab, setSelectedPlanTab] = useState<'premium' | 'basic'>('premium');
  const [showApplePaySheet, setShowApplePaySheet] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  // Direct Login & Password Reset Modal
  const [showDirectAuthModal, setShowDirectAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [directAuthSubMode, setDirectAuthSubMode] = useState<'login' | 'forgot_email' | 'enter_code_new_password' | 'reset_success'>('login');
  const [directEmail, setDirectEmail] = useState('');
  const [directPassword, setDirectPassword] = useState('');
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [sentResetCode, setSentResetCode] = useState<string | null>(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmNewPasswordInput, setConfirmNewPasswordInput] = useState('');
  const [resetSuccessMessage, setResetSuccessMessage] = useState('');
  const [authError, setAuthError] = useState('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState(false);

  const effectiveSubject = customSubjectText.trim() || selectedSubject;

  const daysUntilExam = Math.max(
    1,
    Math.ceil(
      (new Date(effectiveExamDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    )
  );

  const subjectPresets = [
    { name: 'Organic Chemistry', category: 'Sciences' as TopicCategory, icon: FlaskConical, color: 'text-[#4ADE80]' },
    { name: 'Computer Science', category: 'Computer Science & Coding' as TopicCategory, icon: Laptop, color: 'text-[#60A5FA]' },
    { name: 'Calculus & Math', category: 'Mathematics' as TopicCategory, icon: Calculator, color: 'text-[#F59E0B]' },
    { name: 'Biology & Anatomy', category: 'Medicine & Bio' as TopicCategory, icon: Dna, color: 'text-[#F87171]' },
    { name: 'World History', category: 'Humanities & History' as TopicCategory, icon: History, color: 'text-[#C084FC]' },
    { name: 'Psychology', category: 'Humanities & History' as TopicCategory, icon: Brain, color: 'text-[#F472B6]' },
  ];

  const laborStatuses = [
    'Analyzing your timeline & exam schedule...',
    'Structuring daily high-yield study sessions...',
    'Synthesizing 25+ active-recall cards & 15+ quizzes...',
    'Finalizing your AI Study Coach roadmap...',
  ];

  // Auto-advance Labor Illusion on Screen 4
  useEffect(() => {
    if (currentStep === 'labor_illusion') {
      setLaborStepIndex(0);
      const interval = setInterval(() => {
        setLaborStepIndex((prev) => {
          if (prev < laborStatuses.length - 1) {
            return prev + 1;
          } else {
            clearInterval(interval);
            setTimeout(() => {
              setCurrentStep('plan_summary');
            }, 600);
            return prev;
          }
        });
      }, 750);
      return () => clearInterval(interval);
    }
  }, [currentStep]);

  // Request Code for Email Verification
  const handleRequestVerificationCode = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!authName.trim()) {
      setAuthError('Please enter what we should call you.');
      return;
    }

    const trimmedEmail = authEmail.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setAuthError('Please enter a valid, real email address.');
      return;
    }

    if (!authPassword || authPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    // Generate random 6-digit verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setSentCode(code);
    setAuthStep('verification');

    // Dispatch automated verification email
    fetch('/api/auth/send-verification-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: trimmedEmail,
        name: authName.trim(),
        code,
      }),
    }).catch((err) => {
      console.warn('Automated email dispatch error:', err);
    });
  };

  // Confirm Verification Code & Register User
  const handleVerifyCodeAndCreateAccount = () => {
    setAuthError('');
    if (verificationCode.trim() !== sentCode) {
      setAuthError('Invalid verification code. Please check your email inbox.');
      return;
    }

    setIsVerifyingCode(true);
    setTimeout(() => {
      setIsVerifyingCode(false);
      try {
        const registered = registerAccount(
          authName.trim(),
          authEmail.trim().toLowerCase(),
          authPassword,
          'email'
        );
        setCreatedUserProfile(registered);
        setCurrentStep('paywall_subscription');
      } catch (err: any) {
        setAuthError(err.message || 'Error creating account. Please try again.');
      }
    }, 600);
  };

  // SSO Registration Handler
  const handleSSORegistration = (provider: 'google' | 'apple') => {
    setAuthError('');
    if (!authName.trim()) {
      setAuthError('Please enter your name first.');
      return;
    }

    setIsSubmittingAuth(true);
    setTimeout(() => {
      setIsSubmittingAuth(false);
      const ssoEmail = `${authName.toLowerCase().replace(/\s+/g, '')}@${provider === 'google' ? 'gmail.com' : 'icloud.com'}`;
      let user: UserProfile;
      const existing = findAccountByEmail(ssoEmail);
      if (existing) {
        user = authenticateAccount(ssoEmail, '', provider);
      } else {
        user = registerAccount(authName.trim(), ssoEmail, `sso_${Date.now()}`, provider);
      }
      setCreatedUserProfile(user);
      setCurrentStep('paywall_subscription');
    }, 500);
  };

  // Finalize Onboarding & Generate Full Deck
  const handleFinalizeSubscription = (isTrial: boolean) => {
    if (!createdUserProfile) return;

    setIsProcessingPayment(true);

    setTimeout(() => {
      setIsProcessingPayment(false);
      setShowApplePaySheet(false);

      const user = {
        ...createdUserProfile,
        targetExamTitle: effectiveSubject,
        targetExamDate: effectiveExamDate,
        plan: isTrial ? ('pro' as const) : ('free' as const),
        trialStartedAt: isTrial ? new Date().toISOString() : undefined,
        hasBillingInfo: isTrial ? true : false,
      };

      // Generate customized study deck with strict minimums (25 flashcards, 15 quizzes)
      const deckId = `deck_coach_${Date.now()}`;
      const cardsCount = 25;

      const generatedCards: Flashcard[] = Array.from({ length: cardsCount }).map((_, idx) => {
        const dayNum = Math.min(daysUntilExam, Math.floor(idx / 3) + 1);
        return {
          id: `card_${deckId}_${idx}`,
          deckId,
          question: `[Day ${dayNum}] Active Recall #${idx + 1}: What is the core mechanism governing ${effectiveSubject}?`,
          answer: `Fundamental Principle #${idx + 1}: Apply essential equations/mechanisms for ${effectiveSubject}, structure variables, and check constraints.`,
          explanation: `Mastering this concept ensures top performance for target grade ${targetGrade}.`,
          difficulty: idx % 3 === 0 ? 'easy' : idx % 3 === 1 ? 'medium' : 'hard',
          masteryLevel: 0,
        };
      });

      const quizzesCount = 15;
      const generatedQuizzes: QuizQuestion[] = Array.from({ length: quizzesCount }).map((_, idx) => {
        const dayNum = Math.min(daysUntilExam, Math.floor(idx / 2) + 1);
        return {
          id: `quiz_${deckId}_${idx}`,
          deckId,
          type: 'multiple_choice',
          prompt: `[Day ${dayNum}] Question #${idx + 1}: Which method produces optimal results when solving ${effectiveSubject} problems?`,
          options: [
            { id: 'opt-1', text: `Systematically derive equations, verify edge cases, and apply core principles`, isCorrect: true },
            { id: 'opt-2', text: `Rely solely on intuitive guessing without checking boundary limits`, isCorrect: false },
            { id: 'opt-3', text: `Omit variable definitions and skip step-by-step verification`, isCorrect: false },
            { id: 'opt-4', text: `Memorize isolated formulas without understanding mechanisms`, isCorrect: false },
          ],
          correctAnswerId: 'opt-1',
          explanation: `Structured derivation and verification are proven to achieve grade ${targetGrade}.`,
          hint: `Focus on step-by-step logic and constraint checks.`,
        };
      });

      // Build daily schedule items for all remaining days
      const scheduleItems: CoachScheduleItem[] = Array.from({ length: Math.min(14, daysUntilExam) }).map((_, idx) => ({
        id: `sched_${idx + 1}`,
        day: `Day ${idx + 1}`,
        task: idx === 0
          ? `Foundations & Core Terminology in ${effectiveSubject}`
          : idx === 1
          ? `Key Mechanisms & Derivations`
          : idx === 2
          ? `Mid-Plan Diagnostic & Targeted Weakness Practice`
          : `High-Yield Exam Simulation & Speed Drills`,
        durationMins: 15,
        category,
        focusTopics: [`${effectiveSubject} Part ${idx + 1}`],
        method: 'Active Recall + Spaced Repetition Flashcards & Quizzes',
        isCompleted: false,
        plannedResources: [
          `3 Flashcards on ${effectiveSubject} Topic ${idx + 1}`,
          `2 Quiz Questions on ${effectiveSubject} Practice`,
        ],
      }));

      const generatedSummary: StudySummary = {
        id: `sum_${deckId}`,
        deckId,
        title: `${effectiveSubject} (${targetGrade} Study Plan)`,
        summaryMarkdown: `### ${effectiveSubject} Executive Roadmap\n\n- **Target Grade**: ${targetGrade}\n- **Exam Date**: ${effectiveExamDate} (${daysUntilExam} Days Remaining)\n- **Daily Target**: 15 minutes of structured active recall practice.\n\nYour customized schedule automatically organizes all 25 flashcards and 15 quizzes across your remaining study days.`,
        keyConcepts: [
          { title: 'Core Definitions & Foundations', detail: `Primary equations, variables, and axioms for ${effectiveSubject}.` },
          { title: 'Step-by-Step Mechanisms', detail: `Problem solving strategies and mathematical derivations.` },
          { title: 'High-Yield Exam Edge Cases', detail: `Common pitfalls, boundary conditions, and time management.` },
        ],
        schedule: scheduleItems,
      };

      const generatedDeck: StudyDeck = {
        id: deckId,
        title: `${effectiveSubject} (${targetGrade} Plan)`,
        topic: effectiveSubject,
        category,
        description: `Custom AI Coach study plan generated for exam on ${effectiveExamDate}. Target Grade: ${targetGrade}.`,
        createdAt: new Date().toISOString(),
        lastStudiedAt: new Date().toISOString(),
        flashcardCount: generatedCards.length,
        quizCount: generatedQuizzes.length,
        masteryProgress: 0,
        tags: ['AI Coach Plan', targetGrade, `${daysUntilExam} Days Left`],
        isOfflineSaved: true,
        isPro: isTrial,
      };

      migrateGuestDataToUser(user.id);
      onDeckCreated(generatedDeck, generatedCards, generatedQuizzes, generatedSummary);
      onLoginSuccess(user, true);
    }, 600);
  };

  const handleDirectSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsSubmittingAuth(true);

    setTimeout(() => {
      setIsSubmittingAuth(false);
      try {
        const user = authenticateAccount(directEmail.trim(), directPassword, 'email');
        setShowDirectAuthModal(false);
        onLoginSuccess(user, false);
      } catch (err: any) {
        setAuthError(err.message || 'Invalid credentials.');
      }
    }, 400);
  };

  const handleSendResetEmail = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    const input = directEmail.trim();
    if (!input) {
      setAuthError('Please enter your registered account email.');
      return;
    }

    setIsSubmittingAuth(true);
    setTimeout(() => {
      setIsSubmittingAuth(false);
      try {
        // Find account matching input, get its registered email address, and generate code
        const { email: targetEmail, code, name } = generatePasswordResetCode(input);
        
        setDirectEmail(targetEmail);
        setSentResetCode(code);
        setDirectAuthSubMode('enter_code_new_password');

        // Dispatch email with code directly to that target account email address via Resend
        fetch('/api/auth/send-password-reset-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: targetEmail,
            name,
            code,
          }),
        }).catch((err) => {
          console.warn('Automated reset email dispatch error:', err);
        });
      } catch (err: any) {
        setAuthError(err.message || 'Failed to request password reset code.');
      }
    }, 500);
  };

  const handleSaveNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');

    if (!resetCodeInput.trim()) {
      setAuthError('Please enter the 6-digit verification code.');
      return;
    }

    if (!newPasswordInput || newPasswordInput.length < 6) {
      setAuthError('New password must be at least 6 characters long.');
      return;
    }

    if (newPasswordInput !== confirmNewPasswordInput) {
      setAuthError('New passwords do not match. Please re-type your password.');
      return;
    }

    setIsSubmittingAuth(true);
    setTimeout(() => {
      setIsSubmittingAuth(false);
      try {
        verifyAndResetPassword(directEmail.trim(), resetCodeInput, newPasswordInput);
        setDirectPassword('');
        setNewPasswordInput('');
        setConfirmNewPasswordInput('');
        setResetCodeInput('');
        setSentResetCode(null);
        setResetSuccessMessage('Your password has been reset securely!');
        setDirectAuthSubMode('reset_success');
      } catch (err: any) {
        setAuthError(err.message || 'Failed to reset password. Please check your verification code.');
      }
    }, 600);
  };

  const handleResetSuccessGoToSignIn = () => {
    setAuthError('');
    setDirectPassword('');
    setDirectAuthSubMode('login');
  };

  const handleResetSuccessGoBackToOnboarding = () => {
    setAuthError('');
    setShowDirectAuthModal(false);
    setDirectAuthSubMode('login');
    setCurrentStep('hook');
  };

  const getStepProgressNumber = () => {
    switch (currentStep) {
      case 'hook': return 1;
      case 'subject_date': return 2;
      case 'grade_notes': return 3;
      case 'labor_illusion': return 4;
      case 'plan_summary': return 5;
      case 'push_preprompt': return 6;
      case 'create_account': return 7;
      case 'paywall_subscription': return 8;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A0D0A] text-[#E8EAE8] overflow-y-auto custom-scrollbar font-sans select-none flex flex-col">
      {/* Background Glows */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-gradient-to-b from-[#38EF7D]/10 via-[#11998E]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* Top Header & Navigation Bar */}
      <header className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 relative z-20 shrink-0">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#38EF7D] to-[#11998E] flex items-center justify-center text-[#0A0D0A] font-black shadow-lg shadow-[#38EF7D]/20">
            <BookOpen className="w-4 h-4 text-[#0A0D0A]" />
          </div>
          <div>
            <span className="font-extrabold text-sm sm:text-base tracking-tight text-[#E8EAE8] block leading-tight">Study Pal</span>
            <span className="text-[9px] sm:text-[10px] text-[#4ADE80] font-bold tracking-wider uppercase block leading-tight">AI Study Coach</span>
          </div>
        </div>

        {/* Compact sleek progress bar */}
        {currentStep !== 'hook' && currentStep !== 'labor_illusion' && (
          <div className="flex items-center justify-center mx-2 max-w-[120px] sm:max-w-[180px] w-full">
            <div className="w-full h-1.5 rounded-full bg-[#141E14] overflow-hidden p-[1px] border border-[#283829] shadow-inner shadow-[#38EF7D]/5">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[#38EF7D] to-[#11998E] shadow-sm shadow-[#38EF7D]/30"
                initial={{ width: 0 }}
                animate={{ width: `${(getStepProgressNumber() / 8) * 100}%` }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              />
            </div>
          </div>
        )}

        {/* Always Available Sign In Button */}
        <button
          type="button"
          onClick={() => {
            setAuthMode('login');
            setDirectAuthSubMode('login');
            setAuthError('');
            setShowDirectAuthModal(true);
          }}
          className="px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#141C14] hover:bg-[#1E2B1E] border border-[#2B3A2C] text-xs font-bold text-[#E8EAE8] hover:text-[#38EF7D] transition-all cursor-pointer flex items-center gap-1.5 shrink-0 whitespace-nowrap"
        >
          <User className="w-3.5 h-3.5 text-[#38EF7D] shrink-0" />
          <span>Sign In</span>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-10 relative z-20 flex flex-col justify-center">
        <AnimatePresence mode="wait">

          {/* ========================================================= */}
          {/* SCREEN 1: THE HOOK                                        */}
          {/* ========================================================= */}
          {currentStep === 'hook' && (
            <motion.div
              key="hook"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="text-center space-y-8 my-auto py-6"
            >
              <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-[#38EF7D]/20 blur-xl animate-pulse" />
                <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-[#1A291C] to-[#0F1A10] border border-[#38EF7D]/30 flex items-center justify-center text-[#38EF7D] shadow-2xl">
                  <Brain className="w-12 h-12" />
                </div>
              </div>

              <div className="space-y-4 max-w-xl mx-auto">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#18281A] border border-[#2D4A30] text-[#4ADE80] text-xs font-extrabold uppercase tracking-widest shadow-sm">
                  <Sparkles className="w-3.5 h-3.5 fill-current" />
                  <span>AI Study Coach</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-black text-[#E8EAE8] leading-tight">
                  Acing your next exam <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#38EF7D] to-[#8DA2FF]">
                    starts here.
                  </span>
                </h1>

                <p className="text-sm sm:text-base text-[#A8AAA8] font-medium leading-relaxed">
                  Tell your AI Coach when your test is and what grade you want. It automatically creates 25+ flashcards, 15+ quizzes, and a day-by-day roadmap.
                </p>
              </div>

              <div className="pt-4 max-w-md mx-auto space-y-4">
                <button
                  onClick={() => setCurrentStep('subject_date')}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black text-base shadow-xl shadow-[#38EF7D]/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3 cursor-pointer"
                >
                  <span>Build My AI Study Plan</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <button
                  onClick={() => {
                    setAuthMode('login');
                    setShowDirectAuthModal(true);
                  }}
                  className="text-xs font-semibold text-[#8E928E] hover:text-[#4ADE80] transition-colors cursor-pointer block mx-auto pt-1"
                >
                  Already have an account? <span className="underline font-bold text-[#4ADE80]">Sign in</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SCREEN 2: SUBJECT & MODERN DATE SELECTION                 */}
          {/* ========================================================= */}
          {currentStep === 'subject_date' && (
            <motion.div
              key="subject_date"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 my-auto"
            >
              <div className="space-y-2">
                <span className="text-xs font-black text-[#4ADE80] uppercase tracking-widest block">
                  Question 1 of 3
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#E8EAE8]">
                  What subject is your next big test in?
                </h2>
              </div>

              {/* Subject Presets Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {subjectPresets.map((p) => {
                  const Icon = p.icon;
                  const isSelected = selectedSubject === p.name && !customSubjectText.trim();
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setSelectedSubject(p.name);
                        setCategory(p.category);
                        setCustomSubjectText('');
                      }}
                      className={`p-3.5 rounded-2xl border text-left transition-all flex items-center gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-[#1C2C1D] border-[#38EF7D] text-[#38EF7D] shadow-md shadow-[#38EF7D]/10'
                          : 'bg-[#121712] hover:bg-[#182018] border-[#253225] text-[#A8AAA8]'
                      }`}
                    >
                      <Icon className={`w-5 h-5 shrink-0 ${p.color}`} />
                      <span className="font-bold text-xs sm:text-sm leading-snug">{p.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Subject Input */}
              <div className="space-y-2 pt-1">
                <label className="text-xs font-bold text-[#8E928E] block">
                  Or type custom subject name:
                </label>
                <div className="p-3 rounded-2xl bg-[#121712] border border-[#253225] focus-within:border-[#38EF7D] flex items-center gap-3 transition-colors">
                  <Pencil className="w-4 h-4 text-[#8E928E] shrink-0" />
                  <input
                    type="text"
                    value={customSubjectText}
                    onChange={(e) => setCustomSubjectText(e.target.value)}
                    placeholder="e.g. Constitutional Law, Microeconomics..."
                    className="w-full bg-transparent text-xs sm:text-sm text-[#E8EAE8] placeholder-[#555E55] outline-none font-medium"
                  />
                </div>
              </div>

              {/* Modern Interactive Exam Date Picker (Default Drag Bar & Calendar) */}
              <div className="space-y-3 pt-3 border-t border-[#1C261C]">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#4ADE80] uppercase tracking-wider flex items-center gap-2">
                    <Calendar className="w-4 h-4" /> When is your exam?
                  </label>

                  {/* Calendar Toggle Button when in Drag mode */}
                  {dateViewMode === 'drag' && (
                    <button
                      type="button"
                      onClick={() => setDateViewMode('calendar')}
                      className="px-3 py-1.5 rounded-xl bg-[#121712] hover:bg-[#1C2C1D] border border-[#253225] hover:border-[#38EF7D]/50 text-xs font-extrabold text-[#38EF7D] transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#38EF7D]" />
                      <span>Calendar</span>
                    </button>
                  )}
                </div>

                {/* DEFAULT DRAG BAR SLIDER FOR EXAM DAYS */}
                {dateViewMode === 'drag' && (
                  <div className="space-y-4 p-4 rounded-2xl bg-[#121712] border border-[#253225]">
                    {/* Top Status Badge */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#1A2A1C] border border-[#38EF7D]/40 flex items-center justify-center text-[#38EF7D] font-black text-xs shadow-md shadow-[#38EF7D]/10">
                          {examDays}d
                        </div>
                        <div>
                          <span className="font-extrabold text-xs sm:text-sm text-[#E8EAE8] block">
                            {examDays === 1 ? '1 Day' : `${examDays} Days`} Until Exam
                          </span>
                          <span className="text-[10px] text-[#38EF7D] font-semibold block">
                            {new Date(Date.now() + examDays * 86400000).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>

                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg bg-[#1B291C] text-[#4ADE80] border border-[#2B402D]">
                        {examDays <= 3
                          ? '⚡ Sprint'
                          : examDays <= 10
                          ? '🔥 Intensive'
                          : examDays <= 30
                          ? '🎯 Recommended'
                          : '📚 Long Term'}
                      </span>
                    </div>

                    {/* Interactive Range Input Slider with Circular Thumb */}
                    <div className="space-y-1.5 pt-1">
                      <div className="relative flex items-center">
                        <input
                          type="range"
                          min={1}
                          max={30}
                          value={Math.min(30, examDays)}
                          onChange={(e) => setExamDays(Number(e.target.value))}
                          className="w-full h-3 rounded-lg appearance-none cursor-pointer outline-none transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#38EF7D] [&::-webkit-slider-thumb]:shadow-lg [&::-webkit-slider-thumb]:shadow-[#38EF7D]/50 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#0A0D0A] [&::-webkit-slider-thumb]:hover:scale-110 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#38EF7D] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                          style={{
                            background: `linear-gradient(to right, #38EF7D 0%, #38EF7D ${
                              (Math.min(30, examDays) / 30) * 100
                            }%, #1E281E ${(Math.min(30, examDays) / 30) * 100}%, #1E281E 100%)`,
                          }}
                        />
                      </div>
                      <p className="text-[10px] text-[#8E928E] font-medium text-right">
                        Drag the green circle to adjust timeline (Max 1 Month) &rarr;
                      </p>
                    </div>

                    {/* Milestone Preset Chips */}
                    <div className="flex items-center justify-between gap-1 text-[10px] text-[#8E928E] font-extrabold pt-2 border-t border-[#1C261C] overflow-x-auto scrollbar-none">
                      {[
                        { label: '3 Days', days: 3 },
                        { label: '5 Days', days: 5 },
                        { label: '1 Week', days: 7 },
                        { label: '10 Days', days: 10 },
                        { label: '2 Weeks', days: 14 },
                        { label: '1 Month (30d)', days: 30 },
                      ].map((preset) => (
                        <button
                          key={preset.days}
                          type="button"
                          onClick={() => setExamDays(preset.days)}
                          className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                            examDays === preset.days
                              ? 'bg-[#1C2C1D] text-[#38EF7D] font-black border border-[#38EF7D]/40'
                              : 'hover:text-[#E8EAE8]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* BLACKISH-GREY MODERN CUSTOM CALENDAR WIDGET */}
                {dateViewMode === 'calendar' && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 sm:p-5 rounded-3xl bg-[#101410] border border-[#222A22] shadow-2xl space-y-4"
                  >
                    {/* Calendar Header / Month Controls & Close Button */}
                    <div className="flex items-center justify-between pb-2 border-b border-[#1C241C]">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handlePrevMonth}
                          className="p-2 rounded-xl bg-[#161D16] hover:bg-[#202920] border border-[#283428] text-[#E8EAE8] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-black text-[#E8EAE8] tracking-tight min-w-[120px] text-center">
                          {calendarViewMonth.toLocaleDateString('en-US', {
                            month: 'long',
                            year: 'numeric',
                          })}
                        </span>
                        <button
                          type="button"
                          onClick={handleNextMonth}
                          className="p-2 rounded-xl bg-[#161D16] hover:bg-[#202920] border border-[#283428] text-[#E8EAE8] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      {/* X Button at the top of the calendar to return to drag bar */}
                      <button
                        type="button"
                        onClick={() => setDateViewMode('drag')}
                        className="p-2 rounded-xl bg-[#161D16] hover:bg-[#281818] border border-[#283428] hover:border-[#EF4444] text-[#A8AAA8] hover:text-[#EF4444] transition-all cursor-pointer flex items-center gap-1"
                        title="Close Calendar (Back to Drag Bar)"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Weekday Header Row */}
                    <div className="grid grid-cols-7 gap-1 text-center">
                      {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                        <span key={d} className="text-[11px] font-black text-[#7A847A]">
                          {d}
                        </span>
                      ))}
                    </div>

                    {/* Calendar Days Grid */}
                    <div className="grid grid-cols-7 gap-1.5">
                      {(() => {
                        const year = calendarViewMonth.getFullYear();
                        const month = calendarViewMonth.getMonth();
                        const totalDays = new Date(year, month + 1, 0).getDate();
                        const firstDayIndex = new Date(year, month, 1).getDay();
                        // Adjust Sunday (0) to 6 for Monday-start grid
                        const offset = (firstDayIndex + 6) % 7;

                        const todayObj = new Date();
                        const todayStr = todayObj.toISOString().split('T')[0];
                        const maxDateObj = new Date();
                        maxDateObj.setDate(maxDateObj.getDate() + 30);
                        const maxDateStr = maxDateObj.toISOString().split('T')[0];

                        const daysArray = [];
                        for (let i = 0; i < offset; i++) {
                          daysArray.push(<div key={`blank-${i}`} />);
                        }

                        for (let day = 1; day <= totalDays; day++) {
                          const dayDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                          const isPast = dayDateStr < todayStr;
                          const isTooFar = dayDateStr > maxDateStr;
                          const isDisabled = isPast || isTooFar;
                          const isToday = dayDateStr === todayStr;
                          const isSelected = dayDateStr === effectiveExamDate;

                          daysArray.push(
                            <button
                              key={day}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => {
                                setCustomExamDate(dayDateStr);
                                setExamDays(calculateDaysFromToday(dayDateStr));
                              }}
                              className={`h-9 sm:h-10 rounded-xl flex flex-col items-center justify-center font-extrabold text-xs transition-all relative ${
                                isDisabled
                                  ? 'bg-[#0E120E] text-[#343C34] cursor-not-allowed border border-transparent'
                                  : isSelected
                                  ? 'bg-[#1C331E] border-2 border-[#38EF7D] text-[#38EF7D] font-black shadow-lg shadow-[#38EF7D]/25 scale-105 z-10 cursor-pointer'
                                  : isToday
                                  ? 'bg-[#162016] border border-[#38EF7D]/50 text-[#E8EAE8] cursor-pointer'
                                  : 'bg-[#141914] hover:bg-[#1D261D] border border-[#222B22] text-[#D2D6D2] hover:text-[#38EF7D] cursor-pointer'
                              }`}
                            >
                              <span>{day}</span>
                              {isToday && (
                                <span className="w-1 h-1 rounded-full bg-[#38EF7D] absolute bottom-1" />
                              )}
                            </button>
                          );
                        }

                        return daysArray;
                      })()}
                    </div>
                  </motion.div>
                )}

                <div className="p-3 rounded-xl bg-[#141C14] border border-[#253A26] flex items-center justify-between text-xs text-[#A8AAA8]">
                  <span>Calculated Study Window:</span>
                  <span className="font-black text-[#38EF7D]">
                    {daysUntilExam} Days Until Exam ({effectiveExamDate})
                  </span>
                </div>
              </div>

              {/* Next Button */}
              <div className="pt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep('hook')}
                  className="p-4 rounded-2xl bg-[#141C14] border border-[#253225] text-[#8E928E] hover:text-[#E8EAE8] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentStep('grade_notes')}
                  className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black text-sm shadow-xl shadow-[#38EF7D]/15 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] transition-all"
                >
                  <span>Next: Target Grade Goal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SCREEN 3: TARGET GRADE & CLASS NOTES                       */}
          {/* ========================================================= */}
          {currentStep === 'grade_notes' && (
            <motion.div
              key="grade_notes"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6 my-auto"
            >
              <div className="space-y-2">
                <span className="text-xs font-black text-[#4ADE80] uppercase tracking-widest block">
                  Questions 2 & 3 of 3
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#E8EAE8]">
                  What grade are you aiming for?
                </h2>
              </div>

              {/* Grade Selector Cards */}
              <div className="grid grid-cols-4 gap-2.5">
                {['A+', 'A', 'B', 'Pass'].map((g) => {
                  const isSelected = targetGrade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setTargetGrade(g)}
                      className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#1C2C1D] border-[#38EF7D] text-[#38EF7D] shadow-lg shadow-[#38EF7D]/20 scale-[1.03]'
                          : 'bg-[#121712] hover:bg-[#182018] border-[#253225] text-[#A8AAA8]'
                      }`}
                    >
                      <span className="text-xl sm:text-2xl font-black block">{g}</span>
                      <span className="text-[10px] font-bold text-[#8E928E] block mt-0.5">
                        {g === 'A+' ? 'Mastery' : g === 'A' ? 'High Honors' : g === 'B' ? 'Solid' : 'Safety'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Class Notes Input (Optional) */}
              <div className="space-y-2 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#E8EAE8] flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#38EF7D]" /> Add Class Notes or Syllabus (Optional)
                  </label>
                  <span className="text-[10px] font-extrabold text-[#38EF7D] bg-[#142616] border border-[#2B4A2E] px-2 py-0.5 rounded-full">
                    Optimizes Study Plan
                  </span>
                </div>
                <textarea
                  rows={3}
                  value={classNotes}
                  onChange={(e) => setClassNotes(e.target.value)}
                  placeholder="Paste lecture topics, chapter outlines, or class notes here to optimize your AI coach deck..."
                  className="w-full p-3.5 rounded-2xl bg-[#121712] border border-[#253225] text-xs text-[#E8EAE8] placeholder-[#555E55] outline-none focus:border-[#38EF7D] transition-colors resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCurrentStep('subject_date')}
                  className="p-4 rounded-2xl bg-[#141C14] border border-[#253225] text-[#8E928E] hover:text-[#E8EAE8] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => setCurrentStep('labor_illusion')}
                  className="flex-1 py-4 px-6 rounded-2xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black text-sm shadow-xl shadow-[#38EF7D]/20 flex items-center justify-center gap-2 cursor-pointer hover:scale-[1.01] transition-all"
                >
                  <Sparkles className="w-4 h-4 fill-current" />
                  <span>Generate My AI Coach Plan</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SCREEN 4: LABOR ILLUSION                                  */}
          {/* ========================================================= */}
          {currentStep === 'labor_illusion' && (
            <motion.div
              key="labor_illusion"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="text-center space-y-8 my-auto py-12"
            >
              <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-[#38EF7D]/20 blur-2xl animate-ping" />
                <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-[#1C2E1D] to-[#0D180E] border-2 border-[#38EF7D] flex items-center justify-center text-[#38EF7D] shadow-2xl relative z-10">
                  <Cpu className="w-14 h-14 animate-pulse" />
                </div>
              </div>

              <div className="space-y-3 max-w-md mx-auto min-h-[90px]">
                <span className="text-xs font-black text-[#4ADE80] uppercase tracking-widest block">
                  AI Coach Synthesizing Plan
                </span>

                <AnimatePresence mode="wait">
                  <motion.h2
                    key={laborStepIndex}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="text-xl sm:text-2xl font-extrabold text-[#E8EAE8]"
                  >
                    {laborStatuses[laborStepIndex]}
                  </motion.h2>
                </AnimatePresence>

                <p className="text-xs text-[#8E928E]">
                  Targeting <span className="text-[#38EF7D] font-bold">{targetGrade}</span> in {effectiveSubject} ({daysUntilExam} Days Left)
                </p>
              </div>

              <div className="flex items-center justify-center gap-2">
                {laborStatuses.map((_, idx) => (
                  <div
                    key={idx}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === laborStepIndex
                        ? 'w-8 bg-[#38EF7D]'
                        : idx < laborStepIndex
                        ? 'w-2 bg-[#1C4A23]'
                        : 'w-2 bg-[#1C241C]'
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SCREEN 5: PLAN SUMMARY                                    */}
          {/* ========================================================= */}
          {currentStep === 'plan_summary' && (
            <motion.div
              key="plan_summary"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6 my-auto"
            >
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#18281A] border border-[#2D4A30] text-[#38EF7D] text-xs font-extrabold uppercase tracking-wider">
                  <CheckCircle2 className="w-4 h-4 text-[#38EF7D]" />
                  <span>25 Flashcards & 15 Quizzes Ready</span>
                </div>
                <h2 className="text-2xl sm:text-4xl font-black text-[#E8EAE8]">
                  Your custom Study Coach plan is ready.
                </h2>
                <p className="text-xs sm:text-sm text-[#A8AAA8]">
                  Saved you hours of manual planning. Here is your automated active recall schedule to hit <span className="text-[#38EF7D] font-bold">{targetGrade}</span>.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-[#121712] border border-[#253225] text-center space-y-1">
                  <Calendar className="w-5 h-5 text-[#38EF7D] mx-auto" />
                  <span className="text-lg sm:text-xl font-black text-[#E8EAE8] block">{daysUntilExam} Days</span>
                  <span className="text-[10px] font-bold text-[#8E928E] block">Until Exam</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#121712] border border-[#253225] text-center space-y-1">
                  <Clock className="w-5 h-5 text-[#8DA2FF] mx-auto" />
                  <span className="text-lg sm:text-xl font-black text-[#E8EAE8] block">15 Mins</span>
                  <span className="text-[10px] font-bold text-[#8E928E] block">Daily Practice</span>
                </div>

                <div className="p-4 rounded-2xl bg-[#121712] border border-[#253225] text-center space-y-1">
                  <Trophy className="w-5 h-5 text-[#F5C896] mx-auto" />
                  <span className="text-lg sm:text-xl font-black text-[#E8EAE8] block">{targetGrade}</span>
                  <span className="text-[10px] font-bold text-[#8E928E] block">Target Grade</span>
                </div>
              </div>

              {/* Timeline Preview */}
              <div className="p-4 sm:p-5 rounded-3xl bg-[#121712] border border-[#253225] space-y-3">
                <div className="flex items-center justify-between text-xs text-[#8E928E] font-bold border-b border-[#1C261C] pb-2">
                  <span>Automated Daily Active Recall Plan</span>
                  <span className="text-[#38EF7D]">{effectiveSubject}</span>
                </div>

                <div className="space-y-2">
                  <div className="p-3 rounded-2xl bg-[#182018] border border-[#2A3A2A] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-xl bg-[#253A26] text-[#38EF7D] font-black flex items-center justify-center text-xs">
                        D1
                      </span>
                      <div>
                        <span className="font-bold text-[#E8EAE8] block">Foundations & Core Terminology</span>
                        <span className="text-[10px] text-[#8E928E]">8 Active Recall Cards • 3 Quiz Questions</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#38EF7D] bg-[#1B2C1C] px-2 py-1 rounded-lg">Today</span>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#182018] border border-[#2A3A2A] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-7 rounded-xl bg-[#1A241A] text-[#8E928E] font-black flex items-center justify-center text-xs">
                        D2
                      </span>
                      <div>
                        <span className="font-bold text-[#E8EAE8] block">Key Mechanisms & Derivations</span>
                        <span className="text-[10px] text-[#8E928E]">10 Active Recall Cards • 4 Quiz Questions</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-[#8E928E]">Tomorrow</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setCurrentStep('push_preprompt')}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black text-base shadow-xl shadow-[#38EF7D]/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Lock In Plan & Set Reminders</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SCREEN 6: HABIT CONTRACT & PUSH PRE-PROMPT                */}
          {/* ========================================================= */}
          {currentStep === 'push_preprompt' && (
            <motion.div
              key="push_preprompt"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="text-center space-y-6 my-auto py-4"
            >
              <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                <div className="absolute inset-0 rounded-full bg-[#F5C896]/20 blur-xl animate-pulse" />
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#2A2218] to-[#14100B] border border-[#F5C896]/40 flex items-center justify-center text-[#F5C896] shadow-2xl">
                  <Bell className="w-10 h-10" />
                </div>
              </div>

              <div className="space-y-3 max-w-lg mx-auto">
                <span className="text-xs font-black text-[#F5C896] uppercase tracking-widest block">
                  Streak Protection
                </span>

                <h2 className="text-2xl sm:text-4xl font-extrabold text-[#E8EAE8]">
                  Don't break your streak.
                </h2>

                <p className="text-xs sm:text-sm text-[#A8AAA8] leading-relaxed">
                  To hit that <span className="text-[#38EF7D] font-bold">{targetGrade}</span> in {effectiveSubject}, consistency is key. Let your AI Coach remind you exactly what 15-minute chunk to review each day.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#141A14] border border-[#2B3E2D] max-w-md mx-auto text-left space-y-1.5 shadow-xl">
                <div className="flex items-center justify-between text-[10px] text-[#8E928E] font-bold">
                  <span className="flex items-center gap-1 text-[#38EF7D]">
                    <Smartphone className="w-3 h-3" /> Study Pal Coach
                  </span>
                  <span>NOW</span>
                </div>
                <p className="text-xs font-semibold text-[#E8EAE8]">
                  Day 1 Ready: 8 quick flashcards & 3 quiz questions to keep your {targetGrade} streak alive!
                </p>
              </div>

              <div className="space-y-3 max-w-md mx-auto pt-2">
                <button
                  onClick={() => {
                    setNotificationsEnabled(true);
                    setCurrentStep('create_account');
                  }}
                  className="w-full py-4 px-6 rounded-2xl bg-[#38EF7D] hover:bg-[#4ADE80] text-[#0A0D0A] font-black text-sm shadow-xl shadow-[#38EF7D]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Bell className="w-4 h-4 fill-current" />
                  <span>Enable Coach Reminders</span>
                </button>

                <button
                  onClick={() => setCurrentStep('create_account')}
                  className="text-xs font-semibold text-[#8E928E] hover:text-[#E8EAE8] transition-colors cursor-pointer block mx-auto py-1"
                >
                  I'll remember on my own
                </button>
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SCREEN 6.5: MANDATORY SECURE ACCOUNT CREATION             */}
          {/* ========================================================= */}
          {currentStep === 'create_account' && (
            <motion.div
              key="create_account"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6 my-auto py-2"
            >
              <div className="text-center space-y-2 max-w-lg mx-auto">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#18281A] border border-[#2D4A30] text-[#38EF7D] text-xs font-extrabold uppercase tracking-wider">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#38EF7D]" />
                  <span>Step 7 of 8 • Account Security</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-[#E8EAE8]">
                  What should we call you?
                </h2>

                <p className="text-xs text-[#A8AAA8]">
                  Create a secure, protected account so your AI Study Coach plan and decks are safely saved.
                </p>
              </div>

              {authError && (
                <div className="p-3.5 rounded-2xl bg-[#2C1818] border border-[#5A2828] text-xs text-[#F87171] flex items-center gap-2 max-w-md mx-auto">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {/* Account Form Card */}
              <div className="p-5 sm:p-6 rounded-3xl bg-[#121712] border border-[#253225] max-w-md mx-auto space-y-4 shadow-xl">
                {authStep === 'details' ? (
                  <form onSubmit={handleRequestVerificationCode} className="space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">
                        Full Name
                      </label>
                      <div className="p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] focus-within:border-[#38EF7D] flex items-center gap-2.5">
                        <User className="w-4 h-4 text-[#8E928E] shrink-0" />
                        <input
                          type="text"
                          required
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          placeholder="e.g. Alex Morgan"
                          className="w-full bg-transparent text-xs text-[#E8EAE8] placeholder-[#555E55] outline-none font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">
                        Email Address (Real & Verified)
                      </label>
                      <div className="p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] focus-within:border-[#38EF7D] flex items-center gap-2.5">
                        <Mail className="w-4 h-4 text-[#8E928E] shrink-0" />
                        <input
                          type="email"
                          required
                          value={authEmail}
                          onChange={(e) => setAuthEmail(e.target.value)}
                          placeholder="alex@university.edu"
                          className="w-full bg-transparent text-xs text-[#E8EAE8] placeholder-[#555E55] outline-none font-medium"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">
                        Password
                      </label>
                      <div className="p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] focus-within:border-[#38EF7D] flex items-center gap-2.5">
                        <Lock className="w-4 h-4 text-[#8E928E] shrink-0" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-transparent text-xs text-[#E8EAE8] placeholder-[#555E55] outline-none font-medium"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black text-xs sm:text-sm shadow-lg shadow-[#38EF7D]/15 hover:scale-[1.01] transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Send Automated Verification Code</span>
                    </button>

                    <div className="relative py-2 text-center">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[#253225]" /></div>
                      <span className="relative px-3 bg-[#121712] text-[10px] font-bold text-[#8E928E] uppercase">Or quick sign up</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSSORegistration('google')}
                        disabled={isSubmittingAuth}
                        className="py-3 px-3 rounded-2xl bg-[#0A0D0A] hover:bg-[#1A221A] border border-[#253225] text-xs font-bold text-[#E8EAE8] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <GoogleIcon />
                        <span>Google</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSSORegistration('apple')}
                        disabled={isSubmittingAuth}
                        className="py-3 px-3 rounded-2xl bg-[#0A0D0A] hover:bg-[#1A221A] border border-[#253225] text-xs font-bold text-[#E8EAE8] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <AppleIcon />
                        <span>Apple</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  /* Verification Code Step */
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-2xl bg-[#142616] border border-[#2D5832] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-[#38EF7D] font-bold">
                          <Mail className="w-4 h-4" />
                          <span>Verification Code Sent</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            fetch('/api/auth/send-verification-email', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ email: authEmail, name: authName, code: sentCode }),
                            });
                            setAuthError('');
                          }}
                          className="text-[10px] text-[#38EF7D] hover:underline font-bold cursor-pointer"
                        >
                          Resend Code
                        </button>
                      </div>
                      <p className="text-[#A8AAA8] text-[11px] leading-relaxed">
                        We sent a 6-digit verification code to <strong className="text-[#E8EAE8]">{authEmail}</strong>. Please check your email inbox (or spam folder) and enter it below.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider block text-center">
                        Enter 6-Digit Verification Code
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        placeholder="123456"
                        className="w-full p-3.5 rounded-2xl bg-[#0A0D0A] border border-[#38EF7D] text-center text-xl font-mono font-extrabold text-[#E8EAE8] tracking-widest outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setAuthStep('details')}
                        className="p-3.5 rounded-2xl bg-[#0A0D0A] border border-[#253225] text-[#8E928E] hover:text-[#E8EAE8]"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={handleVerifyCodeAndCreateAccount}
                        disabled={isVerifyingCode}
                        className="flex-1 py-3.5 rounded-2xl bg-[#38EF7D] hover:bg-[#4ADE80] text-[#0A0D0A] font-black text-xs sm:text-sm shadow-lg shadow-[#38EF7D]/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {isVerifyingCode ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Verify Email & Save Account</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ========================================================= */}
          {/* SCREEN 7: 3-DAY FREE TRIAL PAYWALL & COMPARISON TOGGLE     */}
          {/* ========================================================= */}
          {currentStep === 'paywall_subscription' && (
            <motion.div
              key="paywall_subscription"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="space-y-6 my-auto py-2"
            >
              <div className="text-center space-y-2 max-w-lg mx-auto">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#18281A] border border-[#2D4A30] text-[#38EF7D] text-xs font-extrabold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 fill-current" />
                  <span>3-Day Free Trial</span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-[#E8EAE8]">
                  Unlock the full power of your AI Coach.
                </h2>

                <p className="text-xs text-[#A8AAA8]">
                  Welcome, <strong className="text-[#38EF7D]">{createdUserProfile?.name}</strong>! Compare options below:
                </p>
              </div>

              {/* Long Pill-Shaped Plan Comparison Toggle */}
              <div className="p-1 rounded-full bg-[#121712] border border-[#253225] flex items-center max-w-md mx-auto shadow-inner">
                <button
                  type="button"
                  onClick={() => setSelectedPlanTab('premium')}
                  className={`flex-1 py-2.5 px-4 rounded-full text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    selectedPlanTab === 'premium'
                      ? 'bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] shadow-md'
                      : 'text-[#8E928E] hover:text-[#E8EAE8]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 fill-current" />
                  <span>3-Day Premium Trial ($0.00)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedPlanTab('basic')}
                  className={`flex-1 py-2.5 px-4 rounded-full text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                    selectedPlanTab === 'basic'
                      ? 'bg-[#222E22] text-[#E8EAE8] shadow-md border border-[#3A4E3A]'
                      : 'text-[#8E928E] hover:text-[#E8EAE8]'
                  }`}
                >
                  <span>Basic Free Plan</span>
                </button>
              </div>

              {/* Plan Comparison Cards */}
              {selectedPlanTab === 'premium' ? (
                <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#1C2C1D] via-[#121712] to-[#162218] border border-[#38EF7D]/40 space-y-4 shadow-2xl relative overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#253A26] pb-3">
                    <div>
                      <span className="text-[10px] font-black text-[#38EF7D] uppercase tracking-widest block">
                        Full Access Included
                      </span>
                      <h3 className="text-lg font-black text-[#E8EAE8]">Premium Tier Features</h3>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-black text-[#38EF7D] block">$0.00 Today</span>
                      <span className="text-[10px] text-[#8E928E] block">3 Days Free, then $9.99/mo</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center gap-3 text-[#E8EAE8]">
                      <Check className="w-4 h-4 text-[#38EF7D] shrink-0" />
                      <span><strong>25+ Active Recall Flashcards & 15+ Quizzes</strong> auto-generated for {effectiveSubject}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[#E8EAE8]">
                      <Check className="w-4 h-4 text-[#38EF7D] shrink-0" />
                      <span><strong>Day-by-Day AI Study Roadmap</strong> targeting grade {targetGrade}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[#E8EAE8]">
                      <Check className="w-4 h-4 text-[#38EF7D] shrink-0" />
                      <span><strong>24/7 Step-by-Step AI Math, Code & Essay Tutor</strong> problem solver</span>
                    </div>
                    <div className="flex items-center gap-3 text-[#E8EAE8]">
                      <Check className="w-4 h-4 text-[#38EF7D] shrink-0" />
                      <span><strong>Adaptive Weakness Diagnostic</strong> auto-creates remedial material</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowApplePaySheet(true)}
                    className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black text-sm sm:text-base shadow-xl shadow-[#38EF7D]/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
                  >
                    <span>Start 3-Day Free Trial ($0.00 Today)</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="p-5 sm:p-6 rounded-3xl bg-[#121712] border border-[#253225] space-y-4 shadow-xl">
                  <div className="flex items-center justify-between border-b border-[#253225] pb-3">
                    <div>
                      <span className="text-[10px] font-black text-[#8E928E] uppercase tracking-widest block">
                        Limited Features
                      </span>
                      <h3 className="text-lg font-black text-[#E8EAE8]">Basic Free Tier</h3>
                    </div>
                    <span className="text-base font-black text-[#A8AAA8]">Free Forever</span>
                  </div>

                  <div className="space-y-2.5 text-xs text-[#A8AAA8]">
                    <div className="flex items-center gap-3">
                      <Check className="w-4 h-4 text-[#8E928E] shrink-0" />
                      <span>Standard 5 cards per set limit</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Check className="w-4 h-4 text-[#8E928E] shrink-0" />
                      <span>Basic flashcard viewer without day-by-day AI roadmap</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Check className="w-4 h-4 text-[#8E928E] shrink-0" />
                      <span>5 AI Tutor queries per day limit</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleFinalizeSubscription(false)}
                    className="w-full py-3.5 px-6 rounded-2xl bg-[#1F2A1F] hover:bg-[#283828] text-[#E8EAE8] border border-[#2B3A2C] font-bold text-xs sm:text-sm transition-all cursor-pointer mt-2"
                  >
                    Continue with Basic Free Plan
                  </button>
                </div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Apple Pay / In-App Purchase Bottom Sheet Modal */}
      {showApplePaySheet && (
        <div className="fixed inset-0 z-50 bg-[#0A0D0A]/85 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="w-full max-w-md p-6 rounded-t-3xl sm:rounded-3xl bg-[#161B16] border border-[#2B3E2D] shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#253A26] pb-3">
              <div className="flex items-center gap-2">
                <AppleIcon />
                <span className="font-black text-sm text-[#E8EAE8]">In-App Purchase</span>
              </div>
              <button
                onClick={() => setShowApplePaySheet(false)}
                className="text-[#8E928E] hover:text-[#E8EAE8] text-xs font-bold"
              >
                Cancel
              </button>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-[#0D120D] border border-[#233524] space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#E8EAE8]">
                  <span>Study Pal Pro (3-Day Free Trial)</span>
                  <span className="text-[#38EF7D]">$0.00</span>
                </div>
                <p className="text-[11px] text-[#8E928E]">
                  Account: <strong className="text-[#E8EAE8]">{createdUserProfile?.email}</strong>
                </p>
                <p className="text-[10px] text-[#A8AAA8]">
                  After 3-day trial ends, subscription automatically renews at $9.99/mo unless cancelled in Settings.
                </p>
              </div>
            </div>

            <button
              onClick={() => handleFinalizeSubscription(true)}
              disabled={isProcessingPayment}
              className="w-full py-4 rounded-2xl bg-white text-black hover:bg-gray-200 font-black text-sm flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg"
            >
              {isProcessingPayment ? (
                <Loader2 className="w-5 h-5 animate-spin text-black" />
              ) : (
                <>
                  <AppleIcon />
                  <span>Double-Click to Subscribe</span>
                </>
              )}
            </button>
          </motion.div>
        </div>
      )}

      {/* Direct Sign-In & Password Reset Modal */}
      {showDirectAuthModal && (
        <div className="fixed inset-0 z-50 bg-[#0A0D0A]/85 backdrop-blur-md flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-md p-6 rounded-3xl bg-[#121712] border border-[#2D3E2E] shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#1F2B20] border border-[#2F4531] flex items-center justify-center text-[#38EF7D]">
                  {directAuthSubMode === 'login' ? (
                    <User className="w-4 h-4" />
                  ) : directAuthSubMode === 'reset_success' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#38EF7D]" />
                  ) : (
                    <KeyRound className="w-4 h-4" />
                  )}
                </div>
                <h3 className="font-extrabold text-base sm:text-lg text-[#E8EAE8]">
                  {directAuthSubMode === 'login' && 'Sign In to Study Pal'}
                  {directAuthSubMode === 'forgot_email' && 'Reset Account Password'}
                  {directAuthSubMode === 'enter_code_new_password' && 'Enter Code & New Password'}
                  {directAuthSubMode === 'reset_success' && 'Password Reset Complete'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDirectAuthModal(false);
                  setDirectAuthSubMode('login');
                  setAuthError('');
                }}
                className="text-xs font-bold text-[#8E928E] hover:text-[#E8EAE8] transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>

            {authError && (
              <div className="p-3 rounded-xl bg-[#2D1A1A] border border-[#5A2828] text-xs text-[#F87171] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            {/* VIEW 1: SIGN IN FORM */}
            {directAuthSubMode === 'login' && (
              <form onSubmit={handleDirectSignIn} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">Email</label>
                  <input
                    type="email"
                    required
                    value={directEmail}
                    onChange={(e) => setDirectEmail(e.target.value)}
                    placeholder="alex@university.edu"
                    className="w-full p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] text-xs text-[#E8EAE8] focus:border-[#38EF7D] outline-none transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthError('');
                        setDirectAuthSubMode('forgot_email');
                      }}
                      className="text-[11px] font-bold text-[#38EF7D] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={directPassword}
                    onChange={(e) => setDirectPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] text-xs text-[#E8EAE8] focus:border-[#38EF7D] outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3.5 rounded-2xl bg-[#38EF7D] hover:bg-[#4ADE80] text-[#0A0D0A] font-black text-xs sm:text-sm shadow-lg shadow-[#38EF7D]/15 flex items-center justify-center gap-2 cursor-pointer transition-all mt-2"
                >
                  {isSubmittingAuth ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Sign In</span>}
                </button>
              </form>
            )}

            {/* VIEW 2: REQUEST RESET EMAIL */}
            {directAuthSubMode === 'forgot_email' && (
              <form onSubmit={handleSendResetEmail} className="space-y-4">
                <p className="text-xs text-[#A8AAA8] leading-relaxed">
                  Enter the email address tied to your account. We will automatically send you a 6-digit security code to verify your identity.
                </p>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">Account Email</label>
                  <input
                    type="email"
                    required
                    value={directEmail}
                    onChange={(e) => setDirectEmail(e.target.value)}
                    placeholder="alex@university.edu"
                    className="w-full p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] text-xs text-[#E8EAE8] focus:border-[#38EF7D] outline-none transition-all"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3.5 rounded-2xl bg-[#38EF7D] hover:bg-[#4ADE80] text-[#0A0D0A] font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  {isSubmittingAuth ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      <span>Send Automated Reset Code</span>
                    </>
                  )}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setDirectAuthSubMode('login');
                    }}
                    className="text-xs font-bold text-[#8E928E] hover:text-[#E8EAE8] transition-colors cursor-pointer"
                  >
                    &larr; Back to Sign In
                  </button>
                </div>
              </form>
            )}

            {/* VIEW 3: VERIFY CODE & ENTER NEW PASSWORD */}
            {directAuthSubMode === 'enter_code_new_password' && (
              <form onSubmit={handleSaveNewPassword} className="space-y-3.5">
                <p className="text-xs text-[#A8AAA8] leading-relaxed">
                  Enter the 6-digit code sent to <strong className="text-[#E8EAE8]">{directEmail}</strong> and specify your new password below.
                </p>

                <div className="p-3 rounded-2xl bg-[#142616] border border-[#2D5832] text-xs space-y-1">
                  <p className="font-bold text-[#38EF7D] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Password Reset Code Sent</span>
                  </p>
                  <p className="text-[11px] text-[#A8AAA8]">
                    We emailed a 6-digit verification code to <strong className="text-[#E8EAE8]">{directEmail}</strong>. Please check your inbox (and spam folder) and enter it below.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">6-Digit Verification Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={resetCodeInput}
                    onChange={(e) => setResetCodeInput(e.target.value)}
                    placeholder="123456"
                    className="w-full p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] text-xs text-[#38EF7D] font-mono tracking-widest text-center text-base focus:border-[#38EF7D] outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">New Password</label>
                  <input
                    type="password"
                    required
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="Min 6 characters"
                    className="w-full p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] text-xs text-[#E8EAE8] focus:border-[#38EF7D] outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#8E928E] uppercase tracking-wider">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={confirmNewPasswordInput}
                    onChange={(e) => setConfirmNewPasswordInput(e.target.value)}
                    placeholder="Re-type new password"
                    className="w-full p-3 rounded-2xl bg-[#0A0D0A] border border-[#253225] text-xs text-[#E8EAE8] focus:border-[#38EF7D] outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full py-3.5 rounded-2xl bg-[#38EF7D] hover:bg-[#4ADE80] text-[#0A0D0A] font-black text-xs sm:text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-all mt-2"
                >
                  {isSubmittingAuth ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>Save New Password</span>
                  )}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setDirectAuthSubMode('login');
                    }}
                    className="text-xs font-bold text-[#8E928E] hover:text-[#E8EAE8] transition-colors cursor-pointer"
                  >
                    Cancel & Return to Sign In
                  </button>
                </div>
              </form>
            )}

            {/* VIEW 4: RESET SUCCESS & OPTIONS (SIGN IN / GO BACK) */}
            {directAuthSubMode === 'reset_success' && (
              <div className="text-center space-y-5 py-2">
                <div className="w-14 h-14 rounded-2xl bg-[#162A18] border-2 border-[#38EF7D] flex items-center justify-center text-[#38EF7D] mx-auto shadow-xl shadow-[#38EF7D]/20">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-lg font-black text-[#E8EAE8]">
                    Password Saved Securely!
                  </h4>
                  <p className="text-xs text-[#A8AAA8] leading-relaxed max-w-xs mx-auto">
                    Your password for <strong className="text-[#38EF7D]">{directEmail}</strong> has been updated. Please choose your next option:
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={handleResetSuccessGoToSignIn}
                    className="w-full py-3.5 rounded-2xl bg-[#38EF7D] hover:bg-[#4ADE80] text-[#0A0D0A] font-black text-xs sm:text-sm shadow-lg shadow-[#38EF7D]/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
                  >
                    <span>Sign In Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleResetSuccessGoBackToOnboarding}
                    className="w-full py-3.5 rounded-2xl bg-[#1D261E] hover:bg-[#273528] text-[#E8EAE8] border border-[#2D3E2E] font-bold text-xs sm:text-sm transition-all cursor-pointer"
                  >
                    <span>Go Back to Start</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
};
