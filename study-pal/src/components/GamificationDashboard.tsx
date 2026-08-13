import React, { useState } from 'react';
import { UserStats, UserPlan, AchievementBadge, StudyChallenge, LeaderboardUser } from '../types';
import {
  Trophy,
  Flame,
  Award,
  Crown,
  Users,
  Globe,
  CheckCircle2,
  Lock,
  Zap,
  Sparkles,
  BookOpen,
  Code,
  Sigma,
  Search,
  Check,
} from 'lucide-react';

interface Props {
  userStats: UserStats;
  userPlan: UserPlan;
  onUpdateStats: (newStats: UserStats) => void;
  onOpenUpgradeModal: () => void;
}

export const GamificationDashboard: React.FC<Props> = ({
  userStats,
  userPlan,
  onUpdateStats,
  onOpenUpgradeModal,
}) => {
  const [activeTab, setActiveTab] = useState<'challenges' | 'leaderboard' | 'badges'>('challenges');
  const [leaderboardFilter, setLeaderboardFilter] = useState<'global' | 'friends'>('global');
  const [searchFriend, setSearchFriend] = useState('');

  // Level & XP math
  const currentXp = userStats.xp ?? 0;
  const currentLevel = userStats.level ?? Math.floor(currentXp / 500);
  const xpForNextLevel = (currentLevel + 1) * 500;
  const xpInCurrentLevel = currentXp % 500;
  const progressPercent = Math.min(100, Math.round((xpInCurrentLevel / 500) * 100));

  // Initial Badges Data
  const badges: AchievementBadge[] = [
    {
      id: 'bdg-study-hero',
      title: 'Active Scholar 🎓',
      description: 'Master 10+ active-recall study flashcards.',
      iconName: 'Award',
      category: 'mastery',
      xpBonus: 200,
      isUnlocked: userStats.totalCardsMastered >= 10,
      unlockedAt: userStats.totalCardsMastered >= 10 ? 'Unlocked' : undefined,
      progressPercent: Math.min(100, Math.round((userStats.totalCardsMastered / 10) * 100)),
    },
    {
      id: 'bdg-first-quiz',
      title: 'Quiz Champion 🏆',
      description: 'Complete 5+ interactive study quizzes.',
      iconName: 'Trophy',
      category: 'quiz',
      xpBonus: 250,
      isUnlocked: userStats.totalQuizzesTaken >= 5,
      unlockedAt: userStats.totalQuizzesTaken >= 5 ? 'Unlocked' : undefined,
      progressPercent: Math.min(100, Math.round((userStats.totalQuizzesTaken / 5) * 100)),
    },
    {
      id: 'bdg-math-scholar',
      title: 'Math Scholar 🧮',
      description: 'Master 10+ Mathematics flashcards.',
      iconName: 'Sigma',
      category: 'mastery',
      xpBonus: 300,
      isUnlocked: userStats.totalCardsMastered >= 10,
      unlockedAt: userStats.totalCardsMastered >= 10 ? 'Unlocked' : undefined,
      progressPercent: Math.min(100, Math.round((userStats.totalCardsMastered / 10) * 100)),
    },
    {
      id: 'bdg-code-architect',
      title: 'Code Architect 💻',
      description: 'Master 15+ Computer Science & Coding cards.',
      iconName: 'Code',
      category: 'mastery',
      xpBonus: 350,
      isUnlocked: userStats.totalCardsMastered >= 15,
      unlockedAt: userStats.totalCardsMastered >= 15 ? 'Unlocked' : undefined,
      progressPercent: Math.min(100, Math.round((userStats.totalCardsMastered / 15) * 100)),
    },
    {
      id: 'bdg-essay-critic',
      title: 'Essay Critic 📝',
      description: 'Submit an essay draft for AI Feedback & Analysis.',
      iconName: 'BookOpen',
      category: 'essay',
      xpBonus: 200,
      isUnlocked: (userPlan.essayAnalysesUsedThisMonth || 0) > 0,
      unlockedAt: (userPlan.essayAnalysesUsedThisMonth || 0) > 0 ? 'Unlocked' : undefined,
      progressPercent: (userPlan.essayAnalysesUsedThisMonth || 0) > 0 ? 100 : 0,
    },
    {
      id: 'bdg-pro-studypal',
      title: 'Study Pal Pro Scholar 👑',
      description: 'Upgrade to Study Pal Pro tier for unlimited access.',
      iconName: 'Crown',
      category: 'pro',
      xpBonus: 500,
      isUnlocked: userPlan.tier === 'premium',
      unlockedAt: userPlan.tier === 'premium' ? 'Pro Member' : undefined,
      progressPercent: userPlan.tier === 'premium' ? 100 : 0,
    },
  ];

  // Daily & Weekly Challenges Data
  const [challenges, setChallenges] = useState<StudyChallenge[]>([
    {
      id: 'ch-daily-cards',
      title: 'Master 5 Flashcards Today',
      description: 'Review and master 5 flashcards across any study deck.',
      xpReward: 150,
      type: 'daily',
      currentCount: Math.min(5, userStats.totalCardsMastered),
      targetCount: 5,
      isCompleted: userStats.completedChallengeIds?.includes('ch-daily-cards') || false,
      category: 'cards',
    },
    {
      id: 'ch-daily-quiz',
      title: 'Score >80% on a Quiz',
      description: 'Complete an interactive quiz with 80% or higher accuracy.',
      xpReward: 200,
      type: 'daily',
      currentCount: userStats.totalQuizzesTaken > 0 ? 1 : 0,
      targetCount: 1,
      isCompleted: userStats.completedChallengeIds?.includes('ch-daily-quiz') || false,
      category: 'quiz',
    },
    {
      id: 'ch-weekly-tutor',
      title: 'Ask AI Tutor 3 Problem Solves',
      description: 'Use the AI Tutor to break down step-by-step math or coding questions.',
      xpReward: 300,
      type: 'weekly',
      currentCount: Math.min(3, userPlan.aiTutorQueriesUsedToday || 0),
      targetCount: 3,
      isCompleted: userStats.completedChallengeIds?.includes('ch-weekly-tutor') || false,
      category: 'tutor',
    },
    {
      id: 'ch-weekly-essay',
      title: 'Analyze 1 Essay Draft',
      description: 'Run AI Essay Feedback & Analysis on an academic draft.',
      xpReward: 250,
      type: 'weekly',
      currentCount: Math.min(1, userPlan.essayAnalysesUsedThisMonth || 0),
      targetCount: 1,
      isCompleted: userStats.completedChallengeIds?.includes('ch-weekly-essay') || false,
      category: 'essay',
    },
  ]);

  // Mock Global & Friends Leaderboard
  const rawLeaderboardUsers: LeaderboardUser[] = [
    {
      id: 'usr-1',
      name: 'Sophia Chen',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
      level: 12,
      xp: 5820,
      badgesCount: 14,
      rank: 1,
      isFriend: true,
    },
    {
      id: 'usr-2',
      name: 'Alexandre Dubois',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      level: 10,
      xp: 4950,
      badgesCount: 11,
      rank: 2,
      isFriend: true,
    },
    {
      id: 'usr-3',
      name: 'Elena Rostova',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      level: 8,
      xp: 3890,
      badgesCount: 8,
      rank: 3,
      isFriend: false,
    },
    {
      id: 'usr-you',
      name: 'You (Study Pal Scholar)',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
      level: currentLevel,
      xp: currentXp,
      badgesCount: badges.filter((b) => b.isUnlocked).length,
      rank: 4,
      isUser: true,
      isFriend: false,
    },
    {
      id: 'usr-5',
      name: 'Marcus Vance',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
      level: 1,
      xp: 120,
      badgesCount: 2,
      rank: 5,
      isFriend: true,
    },
  ];

  const globalLeaderboard = [...rawLeaderboardUsers]
    .sort((a, b) => b.xp - a.xp)
    .map((usr, index) => ({ ...usr, rank: index + 1 }));

  const handleClaimChallenge = (challenge: StudyChallenge) => {
    if (challenge.isCompleted) return;

    const newXp = currentXp + challenge.xpReward;
    const newLevel = Math.floor(newXp / 500);
    const updatedCompletedIds = [...(userStats.completedChallengeIds || []), challenge.id];

    setChallenges((prev) =>
      prev.map((c) => (c.id === challenge.id ? { ...c, isCompleted: true } : c))
    );

    onUpdateStats({
      ...userStats,
      xp: newXp,
      level: newLevel,
      completedChallengeIds: updatedCompletedIds,
    });
  };

  const filteredLeaderboard = globalLeaderboard.filter((u) => {
    if (leaderboardFilter === 'friends' && !u.isFriend && !u.isUser) return false;
    if (searchFriend.trim()) {
      return u.name.toLowerCase().includes(searchFriend.toLowerCase());
    }
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Gamification Level & XP Header */}
      <div className="p-8 sm:p-10 rounded-2xl bg-gradient-to-br from-[#2D382D] via-[#161916] to-[#1C201C] border border-[#3E4A3E] shadow-xl flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-gradient-to-br from-[#8BA888]/10 to-transparent rounded-full blur-3xl pointer-events-none" />
        <div className="flex items-center gap-6 w-full md:w-auto relative z-10">
          <div className="w-24 h-24 rounded-2xl bg-[#1C201C] border border-[#3E4A3E] flex flex-col items-center justify-center shrink-0 shadow-inner">
            <Trophy className="w-10 h-10 text-[#8BA888] mb-1" />
            <span className="text-xs font-black tracking-widest text-[#8BA888] font-mono">LVL {currentLevel}</span>
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-3">
              <h2 className="text-3xl font-serif text-[#E8EAE8]">
                Level {currentLevel} Scholar
              </h2>
              <span className="px-3 py-1 rounded-full bg-[#232823] text-[#8BA888] text-xs font-bold border border-[#3E4A3E] flex items-center gap-1.5 shadow-sm">
                <Trophy className="w-3.5 h-3.5 text-[#8BA888]" />
                Top Scholar
              </span>
            </div>
            <p className="text-sm text-[#A8AAA8]">
              Total XP Earned: <strong className="text-[#8BA888] text-base">{currentXp.toLocaleString()} XP</strong>
            </p>

            {/* XP Progress Bar */}
            <div className="mt-4 space-y-2 max-w-md">
              <div className="flex justify-between text-xs font-semibold text-[#A8AAA8]">
                <span>Progress to Level {currentLevel + 1}</span>
                <span>
                  {xpInCurrentLevel} / 500 XP ({progressPercent}%)
                </span>
              </div>
              <div className="w-full bg-[#0F110F] h-3 rounded-full overflow-hidden border border-[#2D322D]">
                <div
                  className="bg-gradient-to-r from-[#8BA888] to-[#A1BF9E] h-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Pro Booster Badge */}
        <div className="relative z-10 w-full md:w-auto">
          {userPlan.tier === 'free' ? (
            <button
              onClick={onOpenUpgradeModal}
              className="w-full px-6 py-4 rounded-xl bg-[#C0A080] hover:bg-[#D4B89C] text-[#0F110F] font-bold text-sm shadow-lg shadow-black/20 flex items-center justify-center gap-2.5 transition-all shrink-0"
            >
              <Crown className="w-5 h-5 fill-[#0F110F]" />
              <span>Claim Pro +500 XP Boost</span>
            </button>
          ) : (
            <div className="px-6 py-4 rounded-xl bg-[#1C201C] border border-[#3E4A3E] text-sm font-bold text-[#8BA888] flex items-center gap-2 shrink-0 shadow-sm">
              <Crown className="w-5 h-5 text-[#8BA888]" />
              <span>2x Pro XP Multiplier Active</span>
            </div>
          )}
        </div>
      </div>

      {/* Main Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 bg-[#0F110F] p-1.5 rounded-2xl border border-[#2D322D] text-xs font-semibold">
        <button
          onClick={() => setActiveTab('challenges')}
          className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'challenges'
              ? 'bg-[#8BA888] text-[#0F110F] font-bold shadow'
              : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Study Challenges ({challenges.filter((c) => !c.isCompleted).length} Active)</span>
        </button>

        <button
          onClick={() => setActiveTab('leaderboard')}
          className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'leaderboard'
              ? 'bg-[#8BA888] text-[#0F110F] font-bold shadow'
              : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>Global & Friends Leaderboard</span>
        </button>

        <button
          onClick={() => setActiveTab('badges')}
          className={`flex-1 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 ${
            activeTab === 'badges'
              ? 'bg-[#8BA888] text-[#0F110F] font-bold shadow'
              : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Achievements ({badges.filter((b) => b.isUnlocked).length}/{badges.length})</span>
        </button>
      </div>

      {/* Tab 1: Challenges View */}
      {activeTab === 'challenges' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#E8EAE8] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#8BA888]" />
              <span>Daily & Weekly Quest Challenges</span>
            </h3>
            <span className="text-xs text-[#A8AAA8]">Resets at midnight UTC</span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {challenges.map((ch) => {
              const canClaim = ch.currentCount >= ch.targetCount && !ch.isCompleted;
              return (
                <div
                  key={ch.id}
                  className={`p-5 rounded-2xl border transition-all space-y-3 ${
                    ch.isCompleted
                      ? 'bg-[#161916]/60 border-[#2D322D] opacity-80'
                      : 'bg-[#161916] border border-[#2D322D] hover:border-[#3E4A3E]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-full bg-[#232823] text-[#8BA888] text-[10px] font-bold uppercase border border-[#3E4A3E]">
                          {ch.type}
                        </span>
                        <h4 className="text-sm font-bold text-[#E8EAE8]">{ch.title}</h4>
                      </div>
                      <p className="text-xs text-[#A8AAA8] mt-1">{ch.description}</p>
                    </div>

                    <span className="px-2.5 py-1 rounded-xl bg-[#38332D] text-[#C0A080] text-xs font-bold border border-[#C0A080]/30 shrink-0">
                      +{ch.xpReward} XP
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#A8AAA8]">
                      <span>Progress</span>
                      <span>
                        {ch.currentCount} / {ch.targetCount}
                      </span>
                    </div>
                    <div className="w-full bg-[#0F110F] h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-[#8BA888] h-full transition-all"
                        style={{
                          width: `${Math.min(100, (ch.currentCount / ch.targetCount) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Claim Button */}
                  <div className="pt-1 flex justify-end">
                    {ch.isCompleted ? (
                      <span className="text-xs font-bold text-[#8BA888] flex items-center gap-1">
                        <Check className="w-4 h-4" />
                        Completed & Claimed
                      </span>
                    ) : (
                      <button
                        onClick={() => handleClaimChallenge(ch)}
                        disabled={!canClaim}
                        className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                          canClaim
                            ? 'bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] shadow-md shadow-black/20'
                            : 'bg-[#232823] text-[#737873] cursor-not-allowed'
                        }`}
                      >
                        {canClaim ? 'Claim +' + ch.xpReward + ' XP' : 'In Progress'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Leaderboard View */}
      {activeTab === 'leaderboard' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="p-4 rounded-2xl bg-[#161916] border border-[#2D322D] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 bg-[#0F110F] p-1 rounded-xl border border-[#2D322D] text-xs font-semibold w-full sm:w-auto">
              <button
                onClick={() => setLeaderboardFilter('global')}
                className={`px-4 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  leaderboardFilter === 'global'
                    ? 'bg-[#8BA888] text-[#0F110F] font-bold'
                    : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Global Ranks</span>
              </button>
              <button
                onClick={() => setLeaderboardFilter('friends')}
                className={`px-4 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 ${
                  leaderboardFilter === 'friends'
                    ? 'bg-[#8BA888] text-[#0F110F] font-bold'
                    : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Friends Only</span>
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#A8AAA8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchFriend}
                onChange={(e) => setSearchFriend(e.target.value)}
                placeholder="Find friends or rivals..."
                className="w-full bg-[#0F110F] border border-[#2D322D] text-xs text-[#E8EAE8] placeholder-[#787C78] rounded-xl pl-8 pr-3 py-1.5 focus:outline-none focus:border-[#8BA888]"
              />
            </div>
          </div>

          {/* Leaderboard Table */}
          <div className="p-6 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-3 shadow-xl">
            {filteredLeaderboard.map((usr) => (
              <div
                key={usr.id}
                className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                  usr.isUser
                    ? 'bg-[#232823] border-[#8BA888] shadow-md'
                    : 'bg-[#0F110F] border-[#2D322D] hover:border-[#3E4A3E]'
                }`}
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  <span
                    className={`w-6 sm:w-8 text-center font-extrabold text-xs sm:text-sm ${
                      usr.rank === 1
                        ? 'text-[#C0A080]'
                        : usr.rank === 2
                        ? 'text-slate-300'
                        : usr.rank === 3
                        ? 'text-amber-600'
                        : 'text-[#737873]'
                    }`}
                  >
                    #{usr.rank}
                  </span>

                  <img
                    src={usr.avatarUrl}
                    alt={usr.name}
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover border-2 border-[#3E4A3E]"
                  />

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-[#E8EAE8]">{usr.name}</h4>
                      {usr.isUser && (
                        <span className="px-1.5 py-0.5 rounded bg-[#8BA888] text-[#0F110F] text-[9px] font-black uppercase tracking-wider">
                          YOU
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#A8AAA8] mt-1">
                      <span className="font-medium text-[#E8EAE8]">Lvl {usr.level}</span>
                      <span className="text-[#3E4A3E]">•</span>
                      <span>{usr.badgesCount} Badges</span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center w-full sm:w-auto pt-3 sm:pt-0 border-t border-[#2D322D] sm:border-0">
                  <span className="text-sm font-extrabold text-[#8BA888]">
                    {usr.xp.toLocaleString()} XP
                  </span>
                  <div className="text-[10px] text-[#737873] hidden sm:block">{usr.badgesCount} Badges</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Badges View */}
      {activeTab === 'badges' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#E8EAE8] flex items-center gap-2">
              <Award className="w-4 h-4 text-[#8BA888]" />
              <span>Milestone Achievement Badges</span>
            </h3>
            <span className="text-xs text-[#A8AAA8]">
              {badges.filter((b) => b.isUnlocked).length} / {badges.length} Unlocked
            </span>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
            {badges.map((bdg) => (
              <div
                key={bdg.id}
                className={`p-5 rounded-2xl border transition-all space-y-3 relative overflow-hidden ${
                  bdg.isUnlocked
                    ? 'bg-[#161916] border-[#3E4A3E] shadow-lg'
                    : 'bg-[#161916]/50 border-[#2D322D] opacity-70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                      bdg.isUnlocked
                        ? 'bg-[#232823] text-[#8BA888] border-[#8BA888]/40 shadow-inner'
                        : 'bg-[#0F110F] text-[#737873] border-[#2D322D]'
                    }`}
                  >
                    {bdg.isUnlocked ? (
                      <Award className="w-6 h-6" />
                    ) : (
                      <Lock className="w-5 h-5 text-[#737873]" />
                    )}
                  </div>

                  <span className="px-2.5 py-1 rounded-xl bg-[#38332D] text-[#C0A080] text-[10px] font-bold border border-[#C0A080]/30">
                    +{bdg.xpBonus} XP
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-[#E8EAE8] flex items-center gap-1.5">
                    <span>{bdg.title}</span>
                  </h4>
                  <p className="text-[11px] text-[#A8AAA8] mt-1">{bdg.description}</p>
                </div>

                <div className="pt-2 border-t border-[#2D322D] flex items-center justify-between text-[10px]">
                  {bdg.isUnlocked ? (
                    <span className="text-[#8BA888] font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Unlocked ({bdg.unlockedAt})
                    </span>
                  ) : (
                    <span className="text-[#737873]">
                      Progress: {bdg.progressPercent}%
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
