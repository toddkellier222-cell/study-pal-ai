import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  StudyDeck,
  Flashcard,
  QuizQuestion,
  StudySummary,
  UserStats,
  UserPlan,
  DeviceView,
  TopicCategory,
} from './types';
import {
  getSavedDecks,
  saveDecks,
  getSavedFlashcards,
  saveFlashcards,
  getSavedQuizzes,
  saveQuizzes,
  getSavedSummaries,
  saveSummaries,
  getUserStats,
  recordUserActivity,
  saveUserStats,
  getUserPlan,
  saveUserPlan,
  getOfflineSim,
  setOfflineSim,
  getUserProfile,
  saveUserProfile,
  clearUserProfile,
  migrateGuestDataToUser,
} from './utils/storage';
import { UserProfile } from './types';
import { Navbar } from './components/Navbar';
import { DeviceFrame } from './components/DeviceFrame';
import { AIGeneratorModal } from './components/AIGeneratorModal';
import { DeckDetailView } from './components/DeckDetailView';
import { MathCodeTutor } from './components/MathCodeTutor';
import { ProgressAnalytics } from './components/ProgressAnalytics';
import { PremiumUpgradeModal } from './components/PremiumUpgradeModal';
import { AIEssayAnalyzer } from './components/AIEssayAnalyzer';
import { AICoachSession } from './components/AICoachSession';
import { GamificationDashboard } from './components/GamificationDashboard';
import { AuthModal } from './components/AuthModal';
import { SoftSignupModal } from './components/SoftSignupModal';
import { GuestZeroFrictionHero } from './components/GuestZeroFrictionHero';
import { FullScreenOnboarding } from './components/FullScreenOnboarding';
import { UserProfileModal } from './components/UserProfileModal';
import { PersonalizedWelcomeBanner } from './components/PersonalizedWelcomeBanner';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import {
  Sparkles,
  BookOpen,
  Layers,
  HelpCircle,
  MessageSquare,
  Plus,
  Flame,
  Award,
  Crown,
  Search,
  Wifi,
  WifiOff,
  Filter,
  ArrowRight,
  TrendingUp,
  FileText,
  Compass,
  Trophy,
  Trash2,
} from 'lucide-react';

function AppContent({
  userProfile,
  setUserProfile,
}: {
  userProfile: UserProfile | null;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
}) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'decks' | 'studio' | 'tutor' | 'gamification' | 'analytics'>('decks');
  const [studioSubTab, setStudioSubTab] = useState<'generator' | 'essay' | 'coach'>('generator');
  const [device, setDevice] = useState<DeviceView>('desktop');
  const [isOffline, setIsOffline] = useState<boolean>(getOfflineSim());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);

  // Core Data State
  const [decks, setDecks] = useState<StudyDeck[]>(getSavedDecks());
  const [flashcardsMap, setFlashcardsMap] = useState<Record<string, Flashcard[]>>(
    getSavedFlashcards()
  );
  const [quizzesMap, setQuizzesMap] = useState<Record<string, QuizQuestion[]>>(getSavedQuizzes());
  const [summariesMap, setSummariesMap] = useState<Record<string, StudySummary>>(
    getSavedSummaries()
  );
  const [userStats, setUserStats] = useState<UserStats>(getUserStats());
  const [userPlan, setUserPlan] = useState<UserPlan>(getUserPlan());
  const [checkoutNotice, setCheckoutNotice] = useState<string | null>(null);

  // User Profile & Auth Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSoftSignupOpen, setIsSoftSignupOpen] = useState(false);
  const [softSignupDeckTitle, setSoftSignupDeckTitle] = useState<string>('');
  const [softSignupReason, setSoftSignupReason] = useState<string>('completed_session');
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [celebrationNotice, setCelebrationNotice] = useState<string | null>(null);

  const [isForceOnboarding, setIsForceOnboarding] = useState(false);
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [isGeneratorModalOpen, setIsGeneratorModalOpen] = useState(false);
  const [generatorPresetTopic, setGeneratorPresetTopic] = useState<string>('');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [deckToDelete, setDeckToDelete] = useState<StudyDeck | null>(null);

  // Check 3-Day Free Trial Expiration
  useEffect(() => {
    if (userProfile && userProfile.plan === 'pro' && userProfile.trialStartedAt && !userProfile.hasBillingInfo) {
      const elapsedMs = new Date().getTime() - new Date(userProfile.trialStartedAt).getTime();
      const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
      if (elapsedMs >= threeDaysMs) {
        const updatedProfile: UserProfile = { ...userProfile, plan: 'free' };
        setUserProfile(updatedProfile);
        saveUserProfile(updatedProfile);
        setUserPlan((prev) => ({ ...prev, tier: 'free' }));
        setCheckoutNotice('Your 3-Day Free Trial has expired. Upgrade to Pro to unlock unlimited AI Coach features!');
      }
    }
  }, [userProfile]);

  const handleLoginSuccess = (profile: UserProfile, isNewRegistration?: boolean) => {
    setUserProfile(profile);
    saveUserProfile(profile);

    // Migrate any guest-created decks/data to user account
    migrateGuestDataToUser(profile.id);

    // Refresh active state
    setDecks(getSavedDecks(profile.id));
    setFlashcardsMap(getSavedFlashcards(profile.id));
    setQuizzesMap(getSavedQuizzes(profile.id));
    setSummariesMap(getSavedSummaries(profile.id));
    setUserStats(getUserStats(profile.id));

    // Always maintain dark mode
    setIsDarkMode(true);

    if (isNewRegistration) {
      setCelebrationNotice(`🎉 Account created! Welcome, ${profile.name}. Your study sets and progress have been saved.`);
    }
  };

  const handleUpdateProfile = (updated: UserProfile) => {
    setUserProfile(updated);
    saveUserProfile(updated);
  };

  const handleLogout = () => {
    setUserProfile(null);
    clearUserProfile();
    setSelectedDeckId(null);
    setActiveTab('decks');
  };

  const handleToggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (userProfile) {
        const updatedProfile = { ...userProfile, theme: (next ? 'dark' : 'light') as 'dark' | 'light' };
        setUserProfile(updatedProfile);
        saveUserProfile(updatedProfile);
      }
      return next;
    });
  };

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, [isDarkMode]);

  // Verify Stripe Checkout Session on return
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutState = params.get('checkout');
    const sessionId = params.get('session_id');

    if (checkoutState === 'success' && sessionId) {
      fetch(`/api/checkout/verify-session?session_id=${encodeURIComponent(sessionId)}`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setUserPlan((prev) => ({ ...prev, tier: 'premium' }));
            setCheckoutNotice('🎉 Payment verified with Stripe! Your Study Pal Pro subscription is now active.');
          }
        })
        .catch((err) => {
          console.error('Session verification error:', err);
          setUserPlan((prev) => ({ ...prev, tier: 'premium' }));
          setCheckoutNotice('🎉 Welcome to Study Pal Pro! Your subscription is active.');
        })
        .finally(() => {
          window.history.replaceState({}, document.title, window.location.pathname);
        });
    } else if (checkoutState === 'cancel') {
      setCheckoutNotice('Stripe Checkout was cancelled. Upgrade anytime when you are ready!');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Track current loaded user ID to prevent saving stale state during login/logout user switching
  const activeUserIdRef = useRef<string | undefined>(userProfile?.id);
  const isSwitchingUserRef = useRef<boolean>(false);

  // When userProfile?.id changes (Login / Logout / Account Switch)
  useEffect(() => {
    const newUserId = userProfile?.id;
    isSwitchingUserRef.current = true;
    activeUserIdRef.current = newUserId;

    setDecks(getSavedDecks(newUserId));
    setFlashcardsMap(getSavedFlashcards(newUserId));
    setQuizzesMap(getSavedQuizzes(newUserId));
    setSummariesMap(getSavedSummaries(newUserId));
    setUserStats(getUserStats(newUserId));
    setUserPlan(getUserPlan(newUserId));
  }, [userProfile?.id]);

  // Save state only when state changes, skipping the transition frame during account switch
  useEffect(() => {
    if (isSwitchingUserRef.current) return;
    saveDecks(decks, activeUserIdRef.current);
  }, [decks]);

  useEffect(() => {
    if (isSwitchingUserRef.current) return;
    saveFlashcards(flashcardsMap, activeUserIdRef.current);
  }, [flashcardsMap]);

  useEffect(() => {
    if (isSwitchingUserRef.current) return;
    saveQuizzes(quizzesMap, activeUserIdRef.current);
  }, [quizzesMap]);

  useEffect(() => {
    if (isSwitchingUserRef.current) return;
    saveSummaries(summariesMap, activeUserIdRef.current);
  }, [summariesMap]);

  useEffect(() => {
    if (isSwitchingUserRef.current) return;
    saveUserStats(userStats, activeUserIdRef.current);
  }, [userStats]);

  useEffect(() => {
    if (isSwitchingUserRef.current) {
      isSwitchingUserRef.current = false;
      return;
    }
    saveUserPlan(userPlan, activeUserIdRef.current);
  }, [userPlan]);

  const handleAwardXp = (amount: number, reason: string) => {
    setUserStats((prev) => {
      const newXp = (prev.xp ?? 0) + amount;
      const newLevel = Math.floor(newXp / 500);
      return recordUserActivity(
        {
          ...prev,
          xp: newXp,
          level: newLevel,
        },
        0,
        0,
        0,
        amount,
        userProfile?.id
      );
    });
  };

  const handleToggleOffline = () => {
    const nextVal = !isOffline;
    setIsOffline(nextVal);
    setOfflineSim(nextVal);
  };

  const handleTogglePlan = (newTier: 'free' | 'premium') => {
    setUserPlan((prev) => ({
      ...prev,
      tier: newTier,
    }));
  };

  const handleDeckCreated = (
    newDeck: StudyDeck,
    cards: Flashcard[],
    quizzes: QuizQuestion[],
    summary?: StudySummary
  ) => {
    setDecks((prev) => [newDeck, ...prev]);
    if (cards.length > 0) {
      setFlashcardsMap((prev) => ({ ...prev, [newDeck.id]: cards }));
    }
    if (quizzes.length > 0) {
      setQuizzesMap((prev) => ({ ...prev, [newDeck.id]: quizzes }));
    }
    if (summary) {
      setSummariesMap((prev) => ({ ...prev, [newDeck.id]: summary }));
    }
    setSelectedDeckId(newDeck.id);
  };

  const handleDeleteDeck = (deckId: string) => {
    const userId = userProfile?.id;
    setDecks((prev) => {
      const updated = prev.filter((d) => d.id !== deckId);
      saveDecks(updated, userId);
      return updated;
    });

    setFlashcardsMap((prev) => {
      const next = { ...prev };
      delete next[deckId];
      saveFlashcards(next, userId);
      return next;
    });

    setQuizzesMap((prev) => {
      const next = { ...prev };
      delete next[deckId];
      saveQuizzes(next, userId);
      return next;
    });

    setSummariesMap((prev) => {
      const next = { ...prev };
      delete next[deckId];
      saveSummaries(next, userId);
      return next;
    });

    if (selectedDeckId === deckId) {
      setSelectedDeckId(null);
    }
    setDeckToDelete(null);
  };

  const handleUpdateFlashcards = (deckId: string, updated: Flashcard[]) => {
    setFlashcardsMap((prev) => ({ ...prev, [deckId]: updated }));
    // Update user stats with activity tracking
    const totalMastered = updated.filter((c) => (c.masteryLevel || 0) >= 80).length;
    setUserStats((prev) => recordUserActivity(prev, 5, totalMastered, 0));
  };

  const handleUpdateSummary = (deckId: string, updatedSummary: StudySummary) => {
    setSummariesMap((prev) => {
      const updated = { ...prev, [deckId]: updatedSummary };
      saveSummaries(updated, activeUserIdRef.current);
      return updated;
    });
  };

  const handleFinishQuizScore = (deckId: string, scorePercent: number) => {
    setUserStats((prev) => recordUserActivity(prev, 8, 0, 1));
  };

  const handleIncrementGeneratorUsage = () => {
    setUserPlan((prev) => ({
      ...prev,
      generatorsUsedThisMonth: prev.generatorsUsedThisMonth + 1,
    }));
  };

  const handleIncrementTutorUsage = () => {
    setUserPlan((prev) => ({
      ...prev,
      aiTutorQueriesUsedToday: prev.aiTutorQueriesUsedToday + 1,
    }));
  };

  // Filtered Decks List
  const categoriesFilterList = [
    'All',
    'Mathematics',
    'Computer Science & Coding',
    'Sciences',
    'Medicine & Bio',
    'Humanities & History',
  ];

  const filteredDecks = decks.filter((d) => {
    const matchesSearch =
      d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || d.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const selectedDeck = decks.find((d) => d.id === selectedDeckId);

  return (
    <DeviceFrame
      device={device}
      onDeviceChange={setDevice}
      isOffline={isOffline}
    >
      {!userProfile || isForceOnboarding ? (
        <FullScreenOnboarding
          onLoginSuccess={(profile, isNew) => {
            setIsForceOnboarding(false);
            handleLoginSuccess(profile, isNew);
          }}
          onDeckCreated={(newDeck, cards, quizzes, summary) => {
            setIsForceOnboarding(false);
            handleDeckCreated(newDeck, cards, quizzes, summary);
          }}
          isDarkMode={isDarkMode}
        />
      ) : (
        <div
          className={`min-h-screen transition-colors duration-200 flex flex-col font-sans pb-16 ${
            isDarkMode ? 'bg-[#0F110F] text-[#E8EAE8]' : 'bg-[#F4F6F4] text-[#161916]'
          }`}
        >
        <Navbar
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            setSelectedDeckId(null);
          }}
          userPlan={userPlan}
          userStats={userStats}
          onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          userProfile={userProfile}
          onOpenAuthModal={() => setIsAuthModalOpen(true)}
          onOpenProfileModal={() => setIsProfileModalOpen(true)}
          onResetOnboarding={() => setIsForceOnboarding(true)}
        />

        {/* Main Workspace Body */}
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
          {celebrationNotice && (
            <div className="p-4 rounded-2xl bg-[#1C281C] border border-[#3E5C3E] text-xs text-[#A8E8A8] flex items-center justify-between shadow-lg">
              <span className="font-semibold">{celebrationNotice}</span>
              <button
                onClick={() => setCelebrationNotice(null)}
                className="text-[#8BA888] hover:text-[#E8EAE8] ml-4 font-bold p-1"
              >
                ✕
              </button>
            </div>
          )}

          {checkoutNotice && (
            <div className="p-4 rounded-2xl bg-[#1C281C] border border-[#3E5C3E] text-xs text-[#A8E8A8] flex items-center justify-between shadow-lg">
              <span className="font-semibold">{checkoutNotice}</span>
              <button
                onClick={() => setCheckoutNotice(null)}
                className="text-[#8BA888] hover:text-[#E8EAE8] ml-4 font-bold p-1"
              >
                ✕
              </button>
            </div>
          )}

          {/* Selected Deck Detail View */}
          <AnimatePresence mode="wait">
            {selectedDeckId && selectedDeck ? (
              <motion.div
                key={`deck-detail-${selectedDeck.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <DeckDetailView
                  deck={selectedDeck}
                  flashcards={flashcardsMap[selectedDeck.id] || []}
                  quizzes={quizzesMap[selectedDeck.id] || []}
                  summary={summariesMap[selectedDeck.id]}
                  onBack={() => setSelectedDeckId(null)}
                  onUpdateFlashcards={handleUpdateFlashcards}
                  onFinishQuizScore={handleFinishQuizScore}
                  onOpenTutorForDeck={(topic) => {
                    setActiveTab('tutor');
                    setSelectedDeckId(null);
                  }}
                  onDeleteDeck={handleDeleteDeck}
                  onAwardXp={handleAwardXp}
                  onGenerateMoreForTopic={(topic) => {
                    setGeneratorPresetTopic(topic);
                    setIsGeneratorModalOpen(true);
                  }}
                  isGuest={!userProfile}
                  onTriggerSoftSignup={(title, reason) => {
                    setSoftSignupDeckTitle(title);
                    setSoftSignupReason(reason);
                    setIsSoftSignupOpen(true);
                  }}
                  onUpdateSummary={handleUpdateSummary}
                />
              </motion.div>
            ) : activeTab === 'decks' ? (
              /* Dashboard View */
              <motion.div
                key="tab-decks"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="space-y-6"
              >
                {/* Hero Banner (Conditional: Personalized Welcome if logged in, Zero-Friction Guest Input if logged out) */}
                {userProfile ? (
                  <PersonalizedWelcomeBanner
                    userProfile={userProfile}
                    onUpdateProfile={handleUpdateProfile}
                    decks={decks}
                    summariesMap={summariesMap}
                    onSelectDeck={(deckId) => setSelectedDeckId(deckId)}
                    onOpenGenerator={() => setIsGeneratorModalOpen(true)}
                    onOpenCoach={() => {
                      setActiveTab('studio');
                      setStudioSubTab('coach');
                    }}
                    isDarkMode={isDarkMode}
                  />
                ) : (
                  <GuestZeroFrictionHero
                    onDeckCreated={(newDeck, cards, quizzes, summary) => {
                      handleDeckCreated(newDeck, cards, quizzes, summary);
                      setSelectedDeckId(newDeck.id);
                    }}
                    onOpenSoftSignup={(title, reason) => {
                      setSoftSignupDeckTitle(title || 'Study Set');
                      setSoftSignupReason(reason || 'zero_friction');
                      setIsSoftSignupOpen(true);
                    }}
                    isDarkMode={isDarkMode}
                  />
                )}

                {/* Category Filters Bar */}
                <div className="flex items-center justify-between gap-3 overflow-x-auto pb-2 custom-scrollbar">
                  <div className="flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5 text-[#A8AAA8] shrink-0" />
                    {categoriesFilterList.map((cat) => (
                      <motion.button
                        key={cat}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                          selectedCategory === cat
                            ? 'bg-[#8BA888] text-[#0F110F] shadow-sm font-bold'
                            : 'bg-[#161916] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D322D]'
                        }`}
                      >
                        {cat}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Study Decks Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDecks.length === 0 ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="col-span-full py-16 px-6 sm:px-12 rounded-2xl bg-[#161916] border border-[#2D322D] text-center space-y-6 shadow-md relative overflow-hidden"
                    >
                      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-br from-[#8BA888]/5 to-transparent rounded-full blur-3xl pointer-events-none" />

                      <div className="w-20 h-20 rounded-2xl bg-[#1C201C] border border-[#2D322D] text-[#8BA888] flex items-center justify-center mx-auto shadow-inner relative z-10">
                        <BookOpen className="w-10 h-10 stroke-[1.5]" />
                      </div>

                      <div className="max-w-lg mx-auto space-y-3 relative z-10">
                        <h3 className="text-2xl font-serif text-[#E8EAE8]">
                          {searchQuery || selectedCategory !== 'All' ? 'No collections found' : 'Your workspace is empty'}
                        </h3>
                        <p className="text-sm text-[#A8AAA8] leading-relaxed">
                          {searchQuery || selectedCategory !== 'All'
                            ? `No collections match "${searchQuery || selectedCategory}". Adjust your filters or generate a new study matrix.`
                            : 'This secure local workspace is reserved for your curated study modules. Initiate the AI generator to synthesize your first deck.'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-4 pt-4 relative z-10">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setIsGeneratorModalOpen(true)}
                          className="px-6 py-3 rounded-xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] text-sm font-bold shadow-md flex items-center gap-2 transition-colors"
                        >
                          <Sparkles className="w-4 h-4 fill-[#0F110F]" />
                          <span>Synthesize Module</span>
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => setActiveTab('tutor')}
                          className="px-6 py-3 rounded-xl bg-[#0F110F] hover:bg-[#1C201C] border border-[#2D322D] text-[#E8EAE8] text-sm font-bold flex items-center gap-2 transition-colors"
                        >
                          <MessageSquare className="w-4 h-4 text-[#C0A080]" />
                          <span>Explore Topics</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  ) : (
                    filteredDecks.map((deck, index) => {
                      const cardCount = flashcardsMap[deck.id]?.length || deck.flashcardCount;
                      const quizCount = quizzesMap[deck.id]?.length || deck.quizCount;

                      return (
                        <motion.div
                          key={deck.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: index * 0.05 }}
                          whileHover={{ y: -4 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            if (deck.isPro && userPlan.tier !== 'premium') {
                              setIsUpgradeModalOpen(true);
                              return;
                            }
                            setSelectedDeckId(deck.id);
                          }}
                          className="group p-6 rounded-2xl bg-[#161916] border border-[#2D322D] hover:border-[#8BA888]/50 cursor-pointer transition-all duration-300 shadow-md flex flex-col justify-between relative overflow-hidden"
                        >
                          {deck.isPro && (
                            <div className="absolute top-4 right-4 px-2.5 py-1 rounded-full bg-[#1C201C] text-[#C0A080] text-[10px] font-bold border border-[#3E4A3E] flex items-center gap-1.5 z-10 shadow-sm">
                              <Crown className="w-3.5 h-3.5 text-[#C0A080]" />
                              Premium
                            </div>
                          )}

                          <div className="space-y-4">
                            <div className="flex items-center justify-between gap-2">
                              <span className="px-3 py-1 rounded-full bg-[#1A221A] text-[#8BA888] text-[10px] font-bold tracking-wide uppercase border border-[#2D322D]">
                                {deck.category}
                              </span>
                              <div className="flex items-center gap-2">
                                {!deck.isPro && (

                                  <span className="text-[10px] font-mono text-[#8BA888] font-semibold flex items-center gap-1">
                                    <WifiOff className="w-3 h-3" /> Offline
                                  </span>
                                )}
                                <motion.button
                                  whileHover={{ scale: 1.15 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setDeckToDelete(deck);
                                  }}
                                  className="p-1.5 rounded-lg bg-[#232823] hover:bg-[#2D1A1A] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D322D] hover:border-[#5A2828] transition-colors"
                                  title="Delete study set"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </motion.button>
                              </div>
                            </div>
                            <h3 className="text-lg font-serif text-[#E8EAE8] group-hover:text-[#8BA888] transition-colors line-clamp-1">
                              {deck.title}
                            </h3>
                            <p className="text-sm text-[#A8AAA8] line-clamp-2 leading-relaxed">
                              {deck.description}
                            </p>
                          </div>

                          <div className="space-y-3 pt-4">
                            <div className="flex items-center justify-between text-xs text-[#A8AAA8] font-medium border-t border-[#2D322D] pt-4">
                              <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5">
                                  <Layers className="w-4 h-4 text-[#8BA888]" />
                                  {cardCount} cards
                                </span>
                                <span className="flex items-center gap-1.5">
                                  <HelpCircle className="w-4 h-4 text-[#C0A080]" />
                                  {quizCount} quiz
                                </span>
                              </div>
                              <span className="text-[#8BA888] font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1 text-xs">
                                {deck.isPro && userPlan.tier !== 'premium' ? 'Unlock Pro' : 'Study'}{' '}
                                <ArrowRight className="w-3.5 h-3.5" />
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            ) : activeTab === 'studio' ? (
              /* Studio Tab with Sub-navigation */
              <motion.div
                key="tab-studio"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="space-y-6"
              >
                {/* Studio Sub-Tab Bar */}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 bg-[#161916] p-2 sm:p-1.5 rounded-2xl border border-[#2D322D] text-xs font-semibold max-w-xl mx-auto shadow-lg overflow-hidden w-full">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setStudioSubTab('generator')}
                    className={`w-full sm:flex-1 py-2.5 sm:py-2 rounded-xl transition-all flex items-center justify-center gap-2 ${
                      studioSubTab === 'generator'
                        ? 'bg-[#8BA888] text-[#0F110F] font-bold shadow'
                        : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span>AI Set Generator</span>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setStudioSubTab('essay')}
                    className={`w-full sm:flex-1 py-2.5 sm:py-2 rounded-xl transition-all flex items-center justify-center gap-2 ${
                      studioSubTab === 'essay'
                        ? 'bg-[#8BA888] text-[#0F110F] font-bold shadow'
                        : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                    }`}
                  >
                    <FileText className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span>AI Essay Feedback</span>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setStudioSubTab('coach')}
                    className={`w-full sm:flex-1 py-2.5 sm:py-2 rounded-xl transition-all flex items-center justify-center gap-2 ${
                      studioSubTab === 'coach'
                        ? 'bg-[#8BA888] text-[#0F110F] font-bold shadow'
                        : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                    }`}
                  >
                    <Compass className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    <span>AI Study Coach</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#C0A080]/20 text-[#C0A080] border border-[#C0A080]/40 text-[9px] font-black uppercase tracking-wider flex items-center gap-0.5">
                      <Crown className="w-2.5 h-2.5 text-[#C0A080]" /> PRO
                    </span>
                  </motion.button>
                </div>

                {/* Sub tab content */}
                <AnimatePresence mode="wait">
                  {studioSubTab === 'generator' ? (
                    <motion.div
                      key="subtab-generator"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="max-w-2xl mx-auto my-6 p-8 sm:p-10 text-center space-y-6 bg-gradient-to-br from-[#1C241C] via-[#161A16] to-[#201C24] border border-[#3E4A3E] rounded-3xl shadow-2xl relative overflow-hidden"
                    >
                      {/* Ambient Glowing Orbs */}
                      <div className="absolute -top-12 -left-12 w-48 h-48 bg-[#8BA888]/20 rounded-full blur-3xl pointer-events-none" />
                      <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-[#C0A080]/20 rounded-full blur-3xl pointer-events-none" />

                      <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#2D382D] via-[#38332D] to-[#2D384A] text-[#8BA888] border border-[#8BA888]/40 flex items-center justify-center mx-auto shadow-lg shadow-[#8BA888]/10 relative z-10">
                        <Sparkles className="w-10 h-10 text-[#8BA888] animate-pulse" />
                      </div>
                      <div className="space-y-2 relative z-10">
                        <h2 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-[#E8EAE8] via-[#8BA888] to-[#C0A080]">
                          AI Study Set Generator
                        </h2>
                        <p className="text-xs sm:text-sm text-[#A8AAA8] max-w-md mx-auto leading-relaxed">
                          Turn notes, formulas, or code into summaries, flashcards, and quizzes in seconds.
                        </p>
                      </div>

                      {/* Vibrant feature badges */}
                      <div className="flex flex-wrap items-center justify-center gap-2 relative z-10 pt-1">
                        <span className="px-3 py-1 rounded-full bg-[#1C2C1C] border border-[#4A7246] text-[#8BA888] text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                          📝 Smart Summaries
                        </span>
                        <span className="px-3 py-1 rounded-full bg-[#2C241A] border border-[#856846] text-[#C0A080] text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                          🗂️ Active Recall Cards
                        </span>
                        <span className="px-3 py-1 rounded-full bg-[#1F2432] border border-[#4A6296] text-[#8DA2FF] text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                          🎯 Adaptive Quizzes
                        </span>
                      </div>

                      <div className="pt-2 relative z-10">
                        <motion.button
                          whileHover={{ scale: 1.05, boxShadow: "0 0 25px rgba(139, 168, 136, 0.4)" }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setIsGeneratorModalOpen(true)}
                          className="px-8 py-3.5 rounded-2xl bg-gradient-to-r from-[#8BA888] via-[#A8C8A5] to-[#C0A080] text-[#0F110F] font-extrabold text-xs sm:text-sm shadow-xl transition-all duration-300 flex items-center gap-2 mx-auto"
                        >
                          <Sparkles className="w-4 h-4 fill-[#0F110F]" />
                          <span>Open AI Generator Tool</span>
                        </motion.button>
                      </div>
                    </motion.div>
                  ) : studioSubTab === 'essay' ? (
                    <motion.div
                      key="subtab-essay"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <AIEssayAnalyzer
                        userPlan={userPlan}
                        onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
                        onAwardXp={handleAwardXp}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="subtab-coach"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                    >
                      <AICoachSession
                        userStats={userStats}
                        userPlan={userPlan}
                        userProfile={userProfile}
                        onUpdateProfile={handleUpdateProfile}
                        decks={decks}
                        summariesMap={summariesMap}
                        onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
                        onAwardXp={handleAwardXp}
                        onDeckCreated={handleDeckCreated}
                        onSelectDeck={(deckId) => {
                          setSelectedDeckId(deckId);
                          setActiveTab('decks');
                        }}
                        onUpdateUserPlan={(updated) => {
                          setUserPlan(updated);
                          saveUserPlan(updated, userProfile?.id);
                        }}
                        onUpdateSummary={handleUpdateSummary}
                        userId={userProfile?.id}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : activeTab === 'tutor' ? (
              /* Tutor Tab */
              <motion.div
                key="tab-tutor"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <MathCodeTutor
                  userPlan={userPlan}
                  decks={decks}
                  userStats={userStats}
                  onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
                  onIncrementTutorUsage={handleIncrementTutorUsage}
                  onDeckCreated={handleDeckCreated}
                  onOpenDeckInLibrary={(deckId) => {
                    setSelectedDeckId(deckId);
                    setActiveTab('decks');
                  }}
                  onBack={() => setActiveTab('decks')}
                />
              </motion.div>
            ) : activeTab === 'gamification' ? (
              /* Gamification Tab */
              <motion.div
                key="tab-gamification"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <GamificationDashboard
                  userStats={userStats}
                  userPlan={userPlan}
                  onUpdateStats={setUserStats}
                  onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
                />
              </motion.div>
            ) : (
              /* Analytics Tab */
              <motion.div
                key="tab-analytics"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
              >
                <ProgressAnalytics
                  userStats={userStats}
                  userPlan={userPlan}
                  onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Delete Confirmation Modal */}
        {deckToDelete && (
          <div className="fixed inset-0 z-50 bg-[#0F110F]/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-[#161916] border border-[#2D322D] rounded-2xl p-6 max-w-sm w-full space-y-4 text-center shadow-2xl">
              <div className="w-12 h-12 rounded-2xl bg-[#2D1A1A] border border-[#5A2828] text-[#E8A8A8] flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-[#E8EAE8]">Delete Study Deck?</h3>
                <p className="text-xs text-[#A8AAA8]">
                  Are you sure you want to delete <strong className="text-[#E8EAE8]">"{deckToDelete.title}"</strong>? This will permanently remove all associated flashcards and quiz data.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={() => setDeckToDelete(null)}
                  className="flex-1 py-2.5 rounded-xl bg-[#232823] hover:bg-[#2D322D] text-xs font-bold text-[#E8EAE8] border border-[#3E4A3E] transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => handleDeleteDeck(deckToDelete.id)}
                  className="flex-1 py-2.5 rounded-xl bg-[#5A2828] hover:bg-[#7A3232] text-xs font-bold text-white transition-all shadow-lg"
                >
                  Delete Deck
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modals */}
        <AIGeneratorModal
          isOpen={isGeneratorModalOpen}
          onClose={() => {
            setIsGeneratorModalOpen(false);
            setGeneratorPresetTopic('');
          }}
          onDeckCreated={handleDeckCreated}
          userPlan={userPlan}
          onOpenUpgradeModal={() => setIsUpgradeModalOpen(true)}
          onIncrementGeneratorUsage={handleIncrementGeneratorUsage}
          initialTopic={generatorPresetTopic}
        />

        <PremiumUpgradeModal
          isOpen={isUpgradeModalOpen}
          onClose={() => setIsUpgradeModalOpen(false)}
          userPlan={userPlan}
          onTogglePlan={handleTogglePlan}
        />

        <AuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />

        <SoftSignupModal
          isOpen={isSoftSignupOpen}
          onClose={() => setIsSoftSignupOpen(false)}
          onLoginSuccess={handleLoginSuccess}
          deckTitle={softSignupDeckTitle}
          triggerReason={softSignupReason}
        />

        <UserProfileModal
          isOpen={isProfileModalOpen}
          onClose={() => setIsProfileModalOpen(false)}
          userProfile={
            userProfile || {
              id: 'guest_vault',
              name: 'Guest Scholar',
              email: 'guest@studypal.app',
              preferredLanguage: localStorage.getItem('study_pal_preferred_language') || 'English',
              theme: isDarkMode ? 'dark' : 'light',
              joinedDate: 'Today',
              provider: 'email',
            }
          }
          userPlan={userPlan}
          userStats={userStats}
          onUpdateProfile={handleUpdateProfile}
          onLogout={handleLogout}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
        />
      </div>
      )}
    </DeviceFrame>
  );
}

export default function App() {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(getUserProfile());

  const handleUpdateProfile = (updated: UserProfile) => {
    setUserProfile(updated);
    saveUserProfile(updated);
  };

  return (
    <LanguageProvider userProfile={userProfile} onUpdateProfile={handleUpdateProfile}>
      <AppContent userProfile={userProfile} setUserProfile={setUserProfile} />
    </LanguageProvider>
  );
}
