import { StudyDeck, Flashcard, QuizQuestion, StudySummary, UserStats, UserPlan, UserProfile, CoachSession } from '../types';
import { INITIAL_STUDY_DECKS, INITIAL_FLASHCARDS, INITIAL_QUIZZES, INITIAL_SUMMARIES } from '../data/initialDecks';

const STORAGE_KEYS = {
  DECKS: 'aistudy_decks_v2',
  FLASHCARDS: 'aistudy_flashcards_v2',
  QUIZZES: 'aistudy_quizzes_v2',
  SUMMARIES: 'aistudy_summaries_v2',
  STATS: 'aistudy_stats_v2',
  PLAN: 'aistudy_plan_v1',
  OFFLINE_SIM: 'aistudy_offline_sim_v1',
  DARK_MODE: 'aistudy_dark_mode_v1',
  USER_PROFILE: 'aistudy_user_profile_v1',
  ACCOUNTS_VAULT: 'aistudy_accounts_vault_v2',
  COACH_SESSION: 'aistudy_coach_session_v1',
};

export interface StoredAccount {
  id: string;
  email: string; // normalized lowercase
  passwordHash: string;
  name: string;
  avatarUrl: string;
  preferredLanguage?: string;
  joinedDate: string;
  provider: 'email' | 'google' | 'apple';
  resetCode?: string;
  resetCodeExpiry?: number;
  isDeleted?: boolean;
}

// Simple salt & hash helper for client-side account vault verification
function hashPassword(password: string): string {
  let hash = 0;
  const salted = `STUDYPAL_SECURE_SALT_2026_${password}_VAULT`;
  for (let i = 0; i < salted.length; i++) {
    const char = salted.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return `hash_${Math.abs(hash).toString(36)}_${btoa(password.slice(0, 3) + salted.length).slice(0, 8)}`;
}

// Get helper for key scoping - guest/signed-out mode uses isolated guest_vault key
function getKey(baseKey: string, userId?: string): string {
  return userId ? `${baseKey}_${userId}` : `${baseKey}_guest_vault_v3`;
}

const LEGACY_SAMPLE_DECK_IDS = new Set([
  'deck-calculus-101',
  'deck-python-dsa',
  'deck-pro-quantum-algorithms',
  'deck-pro-law-constitutional',
  'deck-quantum-physics',
  'deck-neuroscience',
]);

// ACCOUNT VAULT MANAGERS
export function getStoredAccounts(): StoredAccount[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.ACCOUNTS_VAULT);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

export function saveStoredAccounts(accounts: StoredAccount[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS_VAULT, JSON.stringify(accounts));
  } catch (e) {
    console.error('Failed to save accounts vault', e);
  }
}

export function findAccountByEmail(email: string): StoredAccount | undefined {
  const accounts = getStoredAccounts();
  const normalized = email.trim().toLowerCase();
  return accounts.find((a) => a.email.toLowerCase() === normalized && !a.isDeleted);
}

export function registerAccount(
  name: string,
  email: string,
  password: string,
  provider: 'email' | 'google' | 'apple' = 'email'
): UserProfile {
  const normalizedEmail = email.trim().toLowerCase();
  const existingActive = findAccountByEmail(normalizedEmail);

  if (existingActive) {
    throw new Error('An active account with this email address already exists. Please sign in or delete your existing account first.');
  }

  if (provider === 'email' && password.length < 6) {
    throw new Error('Password must be at least 6 characters long.');
  }

  const userId = `usr_${Math.random().toString(36).substring(2, 9)}`;
  const joinedDate = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=8BA888&color=0F110F&bold=true&size=128`;

  const newAccount: StoredAccount = {
    id: userId,
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    name: name.trim() || normalizedEmail.split('@')[0],
    avatarUrl,
    preferredLanguage: 'English',
    joinedDate,
    provider,
    isDeleted: false,
  };

  // Clean out any old deleted record for this email if present
  let accounts = getStoredAccounts().filter((a) => a.email.toLowerCase() !== normalizedEmail || !a.isDeleted);
  accounts.push(newAccount);
  saveStoredAccounts(accounts);

  // Initialize fresh, isolated stats starting at 0 XP, level 0
  const initialStats: UserStats = {
    totalCardsMastered: 0,
    totalQuizzesTaken: 0,
    totalStudyMinutes: 0,
    categoryMastery: {
      'Mathematics': 0,
      'Computer Science & Coding': 0,
      'Sciences': 0,
      'Medicine & Bio': 0,
    },
    weakConcepts: [],
    lastActiveDate: getTodayDateString(),
    dailyStudyMinutesGoal: 25,
    todayStudyMinutes: 0,
    xp: 0,
    level: 0,
    completedChallengeIds: [],
    unlockedBadgeIds: [],
  };
  saveUserStats(initialStats, userId);

  // Initialize fresh decks and plan
  saveDecks(INITIAL_STUDY_DECKS, userId);
  saveFlashcards(INITIAL_FLASHCARDS, userId);
  saveQuizzes(INITIAL_QUIZZES, userId);
  saveSummaries(INITIAL_SUMMARIES, userId);

  const profile: UserProfile = {
    id: newAccount.id,
    name: newAccount.name,
    email: newAccount.email,
    avatarUrl: newAccount.avatarUrl,
    preferredLanguage: newAccount.preferredLanguage,
    theme: 'dark',
    joinedDate: newAccount.joinedDate,
    provider: newAccount.provider,
  };

  return profile;
}

export function authenticateAccount(
  email: string,
  password: string,
  provider: 'email' | 'google' | 'apple' = 'email'
): UserProfile {
  const normalizedEmail = email.trim().toLowerCase();
  const account = findAccountByEmail(normalizedEmail);

  if (!account) {
    throw new Error('No account found with this email. Please check your spelling or create a new account.');
  }

  if (provider === 'email') {
    const inputHash = hashPassword(password);
    if (account.passwordHash !== inputHash) {
      throw new Error('Incorrect password. Please verify your password or reset it if forgotten.');
    }
  }

  const profile: UserProfile = {
    id: account.id,
    name: account.name,
    email: account.email,
    avatarUrl: account.avatarUrl,
    preferredLanguage: account.preferredLanguage || 'English',
    theme: 'dark',
    joinedDate: account.joinedDate,
    provider: account.provider,
  };

  return profile;
}

export function generatePasswordResetCode(emailOrIdentifier: string): { email: string; code: string; name: string } {
  const normalized = emailOrIdentifier.trim().toLowerCase();
  if (!normalized) {
    throw new Error('Please enter the email address tied to your account.');
  }

  const accounts = getStoredAccounts();
  const index = accounts.findIndex(
    (a) => !a.isDeleted && (a.email.toLowerCase() === normalized || a.name.toLowerCase() === normalized)
  );

  if (index === -1) {
    throw new Error(`No active account found for "${emailOrIdentifier}". Please check your email or sign up for a new account.`);
  }

  const targetAccount = accounts[index];
  const targetEmail = targetAccount.email;

  // Generate a secure 6-digit verification code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiry = Date.now() + 15 * 60 * 1000; // 15 minutes validity

  accounts[index].resetCode = code;
  accounts[index].resetCodeExpiry = expiry;
  saveStoredAccounts(accounts);

  return { email: targetEmail, code, name: targetAccount.name || targetEmail.split('@')[0] };
}

export function verifyAndResetPassword(emailOrIdentifier: string, code: string, newPassword: string): boolean {
  const normalized = emailOrIdentifier.trim().toLowerCase();
  const accounts = getStoredAccounts();
  const index = accounts.findIndex(
    (a) => !a.isDeleted && (a.email.toLowerCase() === normalized || a.name.toLowerCase() === normalized || a.resetCode === code.trim())
  );

  if (index === -1) {
    throw new Error('No matching account found for password reset.');
  }

  const account = accounts[index];
  if (!account.resetCode || account.resetCode !== code.trim()) {
    throw new Error('Invalid verification code. Please check the code sent to your email and try again.');
  }

  if (account.resetCodeExpiry && Date.now() > account.resetCodeExpiry) {
    throw new Error('Verification code has expired. Please request a new verification code.');
  }

  if (newPassword.length < 6) {
    throw new Error('New password must be at least 6 characters long.');
  }

  accounts[index].passwordHash = hashPassword(newPassword);
  delete accounts[index].resetCode;
  delete accounts[index].resetCodeExpiry;
  saveStoredAccounts(accounts);

  return true;
}


// USER-SCOPED DATA STORAGE HELPERS
export function getSavedDecks(userId?: string): StudyDeck[] {
  try {
    const key = getKey(STORAGE_KEYS.DECKS, userId);
    let data = localStorage.getItem(key);

    // Migration helper: if logged-in user key doesn't exist, migrate from legacy un-suffixed key
    if (!data && userId) {
      const legacyData = localStorage.getItem(STORAGE_KEYS.DECKS);
      if (legacyData) {
        data = legacyData;
        localStorage.setItem(key, legacyData);
        localStorage.removeItem(STORAGE_KEYS.DECKS);
      }
    }

    if (!data) {
      localStorage.setItem(key, JSON.stringify(INITIAL_STUDY_DECKS));
      return INITIAL_STUDY_DECKS;
    }
    const parsed: StudyDeck[] = JSON.parse(data);
    const userOnly = parsed.filter((d) => !LEGACY_SAMPLE_DECK_IDS.has(d.id));
    if (userOnly.length !== parsed.length) {
      saveDecks(userOnly, userId);
    }
    return userOnly;
  } catch (e) {
    return INITIAL_STUDY_DECKS;
  }
}

export function saveDecks(decks: StudyDeck[], userId?: string) {
  try {
    const key = getKey(STORAGE_KEYS.DECKS, userId);
    localStorage.setItem(key, JSON.stringify(decks));
  } catch (e) {
    console.error('Failed to save decks', e);
  }
}

export function getSavedFlashcards(userId?: string): Record<string, Flashcard[]> {
  try {
    const key = getKey(STORAGE_KEYS.FLASHCARDS, userId);
    let data = localStorage.getItem(key);

    if (!data && userId) {
      const legacyData = localStorage.getItem(STORAGE_KEYS.FLASHCARDS);
      if (legacyData) {
        data = legacyData;
        localStorage.setItem(key, legacyData);
        localStorage.removeItem(STORAGE_KEYS.FLASHCARDS);
      }
    }

    if (!data) {
      localStorage.setItem(key, JSON.stringify(INITIAL_FLASHCARDS));
      return INITIAL_FLASHCARDS;
    }
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_FLASHCARDS;
  }
}

export function saveFlashcards(cardsMap: Record<string, Flashcard[]>, userId?: string) {
  try {
    const key = getKey(STORAGE_KEYS.FLASHCARDS, userId);
    localStorage.setItem(key, JSON.stringify(cardsMap));
  } catch (e) {
    console.error('Failed to save flashcards', e);
  }
}

export function getSavedQuizzes(userId?: string): Record<string, QuizQuestion[]> {
  try {
    const key = getKey(STORAGE_KEYS.QUIZZES, userId);
    let data = localStorage.getItem(key);

    if (!data && userId) {
      const legacyData = localStorage.getItem(STORAGE_KEYS.QUIZZES);
      if (legacyData) {
        data = legacyData;
        localStorage.setItem(key, legacyData);
        localStorage.removeItem(STORAGE_KEYS.QUIZZES);
      }
    }

    if (!data) {
      localStorage.setItem(key, JSON.stringify(INITIAL_QUIZZES));
      return INITIAL_QUIZZES;
    }
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_QUIZZES;
  }
}

export function saveQuizzes(quizMap: Record<string, QuizQuestion[]>, userId?: string) {
  try {
    const key = getKey(STORAGE_KEYS.QUIZZES, userId);
    localStorage.setItem(key, JSON.stringify(quizMap));
  } catch (e) {
    console.error('Failed to save quizzes', e);
  }
}

export function getSavedSummaries(userId?: string): Record<string, StudySummary> {
  try {
    const key = getKey(STORAGE_KEYS.SUMMARIES, userId);
    let data = localStorage.getItem(key);

    if (!data && userId) {
      const legacyData = localStorage.getItem(STORAGE_KEYS.SUMMARIES);
      if (legacyData) {
        data = legacyData;
        localStorage.setItem(key, legacyData);
        localStorage.removeItem(STORAGE_KEYS.SUMMARIES);
      }
    }

    if (!data) {
      localStorage.setItem(key, JSON.stringify(INITIAL_SUMMARIES));
      return INITIAL_SUMMARIES;
    }
    return JSON.parse(data);
  } catch (e) {
    return INITIAL_SUMMARIES;
  }
}

export function saveSummaries(summaryMap: Record<string, StudySummary>, userId?: string) {
  try {
    const key = getKey(STORAGE_KEYS.SUMMARIES, userId);
    localStorage.setItem(key, JSON.stringify(summaryMap));
  } catch (e) {
    console.error('Failed to save summaries', e);
  }
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysDifference(fromDateStr: string, toDateStr: string): number {
  if (!fromDateStr || !toDateStr) return 0;
  const cleanFrom = fromDateStr.split('T')[0];
  const cleanTo = toDateStr.split('T')[0];
  
  const [fY, fM, fD] = cleanFrom.split('-').map(Number);
  const [tY, tM, tD] = cleanTo.split('-').map(Number);
  
  if (!fY || !fM || !fD || !tY || !tM || !tD) return 0;

  const dateFrom = new Date(fY, fM - 1, fD);
  const dateTo = new Date(tY, tM - 1, tD);

  const diffMs = dateTo.getTime() - dateFrom.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getUserStats(userId?: string): UserStats {
  const todayStr = getTodayDateString();
  const key = getKey(STORAGE_KEYS.STATS, userId);
  try {
    const data = localStorage.getItem(key);
    if (!data) {
      const initialStats: UserStats = {
        totalCardsMastered: 0,
        totalQuizzesTaken: 0,
        totalStudyMinutes: 0,
        categoryMastery: {
          'Mathematics': 0,
          'Computer Science & Coding': 0,
          'Sciences': 0,
          'Medicine & Bio': 0,
        },
        weakConcepts: [],
        lastActiveDate: todayStr,
        dailyStudyMinutesGoal: 25,
        todayStudyMinutes: 0,
        xp: 0,
        level: 0,
        completedChallengeIds: [],
        unlockedBadgeIds: [],
      };
      localStorage.setItem(key, JSON.stringify(initialStats));
      return initialStats;
    }

    const parsed = JSON.parse(data);
    let totalMins = parsed.totalStudyMinutes ?? 0;
    let totalQuizzes = parsed.totalQuizzesTaken ?? 0;
    let totalCards = parsed.totalCardsMastered ?? 0;

    const lastActive = (parsed.lastActiveDate || todayStr).split('T')[0];
    const diffDays = getDaysDifference(lastActive, todayStr);
    const todayMins = diffDays === 0 ? (parsed.todayStudyMinutes ?? 0) : 0;

    const xp = parsed.xp ?? 0;
    const level = parsed.level ?? Math.floor(xp / 500);

    const reconciled: UserStats = {
      ...parsed,
      totalCardsMastered: totalCards,
      totalQuizzesTaken: totalQuizzes,
      totalStudyMinutes: totalMins,
      todayStudyMinutes: todayMins,
      lastActiveDate: todayStr,
      xp,
      level,
      completedChallengeIds: parsed.completedChallengeIds ?? [],
      unlockedBadgeIds: parsed.unlockedBadgeIds ?? [],
    };

    localStorage.setItem(key, JSON.stringify(reconciled));
    return reconciled;
  } catch (e) {
    return {
      totalCardsMastered: 0,
      totalQuizzesTaken: 0,
      totalStudyMinutes: 0,
      categoryMastery: { 'Mathematics': 0, 'Computer Science & Coding': 0 },
      weakConcepts: [],
      lastActiveDate: todayStr,
      dailyStudyMinutesGoal: 25,
      todayStudyMinutes: 0,
      xp: 0,
      level: 0,
      completedChallengeIds: [],
      unlockedBadgeIds: [],
    };
  }
}

export function recordUserActivity(
  stats: UserStats,
  minutesAdded: number = 0,
  cardsMasteredAdded: number = 0,
  quizzesAdded: number = 0,
  xpGainedExtra: number = 0,
  userId?: string
): UserStats {
  const todayStr = getTodayDateString();
  const lastActive = (stats.lastActiveDate || todayStr).split('T')[0];
  const diff = getDaysDifference(lastActive, todayStr);

  let newTodayMins = stats.todayStudyMinutes || 0;
  if (diff > 0) {
    newTodayMins = minutesAdded;
  } else {
    newTodayMins += minutesAdded;
  }

  const newTotalMins = (stats.totalStudyMinutes || 0) + minutesAdded;
  const newTotalCards = (stats.totalCardsMastered || 0) + cardsMasteredAdded;
  const newTotalQuizzes = (stats.totalQuizzesTaken || 0) + quizzesAdded;

  const calculatedXpGained = xpGainedExtra + (cardsMasteredAdded * 25) + (quizzesAdded * 100) + (minutesAdded * 5);
  const newXp = (stats.xp || 0) + calculatedXpGained;
  const newLevel = Math.floor(newXp / 500);

  const unlocked = new Set(stats.unlockedBadgeIds || []);
  if (newTotalQuizzes >= 1) unlocked.add('bdg-first-quiz');
  if (newTotalCards >= 10) unlocked.add('bdg-study-hero');

  const updatedStats: UserStats = {
    ...stats,
    todayStudyMinutes: newTodayMins,
    totalStudyMinutes: newTotalMins,
    totalCardsMastered: newTotalCards,
    totalQuizzesTaken: newTotalQuizzes,
    xp: newXp,
    level: newLevel,
    lastActiveDate: todayStr,
    unlockedBadgeIds: Array.from(unlocked),
  };

  saveUserStats(updatedStats, userId);
  return updatedStats;
}

export function saveUserStats(stats: UserStats, userId?: string) {
  try {
    const key = getKey(STORAGE_KEYS.STATS, userId);
    localStorage.setItem(key, JSON.stringify(stats));
  } catch (e) {
    console.error('Failed to save stats', e);
  }
}

export function getUserPlan(userId?: string): UserPlan {
  const key = getKey(STORAGE_KEYS.PLAN, userId);
  try {
    const data = localStorage.getItem(key);
    if (!data) {
      const defaultPlan: UserPlan = {
        tier: 'free',
        generatorsUsedThisMonth: 0,
        maxFreeGenerationsPerMonth: 5,
        aiTutorQueriesUsedToday: 0,
        maxFreeTutorQueriesPerDay: 10,
        essayAnalysesUsedThisMonth: 0,
        maxFreeEssayAnalysesPerMonth: 2,
        coachingSessionsUsedThisMonth: 0,
        maxFreeCoachingSessionsPerMonth: 2,
        isOfflineSyncEnabled: true,
      };
      localStorage.setItem(key, JSON.stringify(defaultPlan));
      return defaultPlan;
    }
    const parsed = JSON.parse(data);
    return {
      ...parsed,
      essayAnalysesUsedThisMonth: parsed.essayAnalysesUsedThisMonth ?? 0,
      maxFreeEssayAnalysesPerMonth: parsed.maxFreeEssayAnalysesPerMonth ?? 2,
      coachingSessionsUsedThisMonth: parsed.coachingSessionsUsedThisMonth ?? 0,
      maxFreeCoachingSessionsPerMonth: parsed.maxFreeCoachingSessionsPerMonth ?? 2,
    };
  } catch (e) {
    return {
      tier: 'free',
      generatorsUsedThisMonth: 0,
      maxFreeGenerationsPerMonth: 5,
      aiTutorQueriesUsedToday: 0,
      maxFreeTutorQueriesPerDay: 10,
      essayAnalysesUsedThisMonth: 0,
      maxFreeEssayAnalysesPerMonth: 2,
      coachingSessionsUsedThisMonth: 0,
      maxFreeCoachingSessionsPerMonth: 2,
      isOfflineSyncEnabled: true,
    };
  }
}

export function saveUserPlan(plan: UserPlan, userId?: string) {
  try {
    const key = getKey(STORAGE_KEYS.PLAN, userId);
    localStorage.setItem(key, JSON.stringify(plan));
  } catch (e) {
    console.error('Failed to save user plan', e);
  }
}

export function getOfflineSim(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.OFFLINE_SIM) === 'true';
  } catch (e) {
    return false;
  }
}

export function setOfflineSim(sim: boolean) {
  try {
    localStorage.setItem(STORAGE_KEYS.OFFLINE_SIM, sim ? 'true' : 'false');
  } catch (e) {
    console.error(e);
  }
}

export function getUserProfile(): UserProfile | null {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    if (!data) return null;
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save user profile', e);
  }
}

export function clearUserProfile(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.USER_PROFILE);
  } catch (e) {
    console.error('Failed to clear user profile', e);
  }
}

export function deleteUserAccount(userId: string): void {
  try {
    // 1. Remove all user-scoped storage data
    const keysToRemove = [
      `${STORAGE_KEYS.DECKS}_${userId}`,
      `${STORAGE_KEYS.FLASHCARDS}_${userId}`,
      `${STORAGE_KEYS.QUIZZES}_${userId}`,
      `${STORAGE_KEYS.SUMMARIES}_${userId}`,
      `${STORAGE_KEYS.STATS}_${userId}`,
      `${STORAGE_KEYS.PLAN}_${userId}`,
      `${STORAGE_KEYS.COACH_SESSION}_${userId}`,
    ];

    keysToRemove.forEach((key) => {
      try {
        localStorage.removeItem(key);
      } catch (_) {}
    });

    // 2. Mark account as deleted in Accounts Vault (or filter it out)
    const accounts = getStoredAccounts();
    const updatedAccounts = accounts.map((a) => {
      if (a.id === userId) {
        return { ...a, isDeleted: true };
      }
      return a;
    });
    saveStoredAccounts(updatedAccounts);

    // 3. Clear active user profile
    clearUserProfile();
  } catch (e) {
    console.error('Failed to delete user account:', e);
  }
}

export function migrateGuestDataToUser(targetUserId: string): void {
  try {
    const guestUserId = 'guest_vault';

    // Get guest decks, cards, quizzes, summaries
    const guestDecks = getSavedDecks(guestUserId);
    const guestCardsMap = getSavedFlashcards(guestUserId);
    const guestQuizzesMap = getSavedQuizzes(guestUserId);
    const guestSummariesMap = getSavedSummaries(guestUserId);

    if (!guestDecks || guestDecks.length === 0) return;

    // Get target user decks, cards, quizzes, summaries
    const userDecks = getSavedDecks(targetUserId);
    const userCardsMap = getSavedFlashcards(targetUserId);
    const userQuizzesMap = getSavedQuizzes(targetUserId);
    const userSummariesMap = getSavedSummaries(targetUserId);

    // Merge non-duplicate decks
    const existingDeckIds = new Set(userDecks.map((d) => d.id));
    const mergedDecks = [...userDecks];
    const mergedCardsMap = { ...userCardsMap };
    const mergedQuizzesMap = { ...userQuizzesMap };
    const mergedSummariesMap = { ...userSummariesMap };

    guestDecks.forEach((deck) => {
      if (!existingDeckIds.has(deck.id)) {
        mergedDecks.push(deck);
        if (guestCardsMap[deck.id]) mergedCardsMap[deck.id] = guestCardsMap[deck.id];
        if (guestQuizzesMap[deck.id]) mergedQuizzesMap[deck.id] = guestQuizzesMap[deck.id];
        if (guestSummariesMap[deck.id]) mergedSummariesMap[deck.id] = guestSummariesMap[deck.id];
      }
    });

    // Save to target user
    saveDecks(mergedDecks, targetUserId);
    saveFlashcards(mergedCardsMap, targetUserId);
    saveQuizzes(mergedQuizzesMap, targetUserId);
    saveSummaries(mergedSummariesMap, targetUserId);

    const guestCoachSession = getSavedCoachSession(guestUserId);
    if (guestCoachSession && !getSavedCoachSession(targetUserId)) {
      saveCoachSession(guestCoachSession, targetUserId);
    }
  } catch (e) {
    console.error('Failed to migrate guest data to user account:', e);
  }
}

export function getSavedCoachSession(userId?: string): CoachSession | null {
  try {
    const key = getKey(STORAGE_KEYS.COACH_SESSION, userId);
    const data = localStorage.getItem(key);
    if (!data) return null;
    return JSON.parse(data);
  } catch (e) {
    console.error('Failed to load coach session', e);
    return null;
  }
}

export function saveCoachSession(session: CoachSession | null, userId?: string): void {
  try {
    const key = getKey(STORAGE_KEYS.COACH_SESSION, userId);
    if (!session) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(session));
    }
  } catch (e) {
    console.error('Failed to save coach session', e);
  }
}


