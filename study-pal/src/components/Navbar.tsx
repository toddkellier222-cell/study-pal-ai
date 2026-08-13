import React, { useState } from 'react';
import { DeviceView, UserPlan, UserProfile, UserStats } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Crown,
  BookOpen,
  BarChart3,
  MessageSquare,
  Trophy,
  User,
  Sun,
  Moon,
  Flame,
  Award,
  ChevronDown,
  Layers,
  Brain,
  Zap,
} from 'lucide-react';

interface Props {
  activeTab: 'decks' | 'studio' | 'tutor' | 'gamification' | 'analytics';
  onTabChange: (tab: 'decks' | 'studio' | 'tutor' | 'gamification' | 'analytics') => void;
  userPlan: UserPlan;
  userStats: UserStats;
  onOpenUpgradeModal: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  userProfile: UserProfile | null;
  onOpenAuthModal: () => void;
  onOpenProfileModal: () => void;
  onResetOnboarding?: () => void;
}

export const Navbar: React.FC<Props> = ({
  activeTab,
  onTabChange,
  userPlan,
  userStats,
  onOpenUpgradeModal,
  isDarkMode,
  onToggleDarkMode,
  userProfile,
  onOpenAuthModal,
  onOpenProfileModal,
  onResetOnboarding,
}) => {
  const { t } = useLanguage();
  const [isStatsDrawerOpen, setIsStatsDrawerOpen] = useState(false);

  return (
    <>
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 bg-[#121712]/95 backdrop-blur-md border-b border-[#222E22] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Brand Logo & Onboarding Restart Badge */}
            <div className="flex items-center gap-3">
              <div
                onClick={() => onTabChange('decks')}
                className="flex items-center gap-2.5 cursor-pointer group shrink-0"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#38EF7D] to-[#11998E] text-[#0A0D0A] flex items-center justify-center font-black shadow-lg shadow-[#38EF7D]/15 group-hover:scale-105 transition-transform">
                  <BookOpen className="w-5 h-5 text-[#0A0D0A]" />
                </div>
                <div>
                  <span className="text-base font-extrabold tracking-tight text-[#E8EAE8] leading-tight block">
                    Study Pal
                  </span>
                  <span className="text-[10px] font-extrabold text-[#38EF7D] tracking-wider uppercase block">
                    AI Companion
                  </span>
                </div>
              </div>

              {onResetOnboarding && (
                <button
                  onClick={onResetOnboarding}
                  className="hidden md:flex px-2.5 py-1 rounded-xl bg-[#1A261A] hover:bg-[#233523] border border-[#2D452E] text-[10px] font-extrabold text-[#38EF7D] transition-colors cursor-pointer items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 fill-current" />
                  <span>AI Coach Plan</span>
                </button>
              )}
            </div>

            {/* Top Bar Ranks & Collapsible Stats Drawer Trigger */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsStatsDrawerOpen(!isStatsDrawerOpen)}
                className="p-2 rounded-xl bg-[#182018] hover:bg-[#222E22] border border-[#283828] text-[#A8AAA8] hover:text-[#E8EAE8] transition-all cursor-pointer flex items-center gap-1"
                title="Progress & Stats"
              >
                <BarChart3 className="w-4 h-4 text-[#38EF7D]" />
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isStatsDrawerOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Upgrade Button */}
              {userPlan.tier !== 'premium' && (
                <button
                  onClick={onOpenUpgradeModal}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#38EF7D] to-[#11998E] text-[#0A0D0A] font-black text-xs shadow-md hover:scale-105 transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <Crown className="w-3.5 h-3.5 fill-current" />
                  <span className="hidden sm:inline">Pro Upgrade</span>
                </button>
              )}

              {/* Account Profile Button */}
              {userProfile ? (
                <button
                  onClick={onOpenProfileModal}
                  className="flex items-center gap-2 p-1.5 rounded-xl bg-[#182018] hover:bg-[#222E22] border border-[#283828] text-xs font-extrabold transition-all cursor-pointer"
                >
                  <img
                    src={
                      userProfile.avatarUrl ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(userProfile.name)}&background=38EF7D&color=0A0D0A&bold=true`
                    }
                    alt={userProfile.name}
                    className="w-6 h-6 rounded-lg object-cover border border-[#38EF7D]"
                  />
                  <span className="text-[#E8EAE8] max-w-[80px] truncate hidden md:inline">{userProfile.name}</span>
                </button>
              ) : (
                <button
                  onClick={onOpenAuthModal}
                  className="px-3 py-1.5 rounded-xl bg-[#182018] hover:bg-[#222E22] border border-[#283828] text-xs font-extrabold text-[#38EF7D] transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Collapsible Top Progress & Stats Drawer */}
      <AnimatePresence>
        {isStatsDrawerOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-[#0D110D] border-b border-[#222E22] px-4 py-3 text-xs overflow-hidden z-30"
          >
            <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-2xl bg-[#141A14] border border-[#222E22] flex items-center gap-3">
                <Flame className="w-5 h-5 text-[#F59E0B]" />
                <div>
                  <span className="text-[10px] text-[#8E928E] font-bold block">Study Streak</span>
                  <span className="font-extrabold text-[#E8EAE8] text-sm">3 Days Active</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#141A14] border border-[#222E22] flex items-center gap-3">
                <BookOpen className="w-5 h-5 text-[#38EF7D]" />
                <div>
                  <span className="text-[10px] text-[#8E928E] font-bold block">Cards Mastered</span>
                  <span className="font-extrabold text-[#E8EAE8] text-sm">{userStats.totalCardsMastered || 0} Cards</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#141A14] border border-[#222E22] flex items-center gap-3">
                <Award className="w-5 h-5 text-[#60A5FA]" />
                <div>
                  <span className="text-[10px] text-[#8E928E] font-bold block">Quizzes Taken</span>
                  <span className="font-extrabold text-[#E8EAE8] text-sm">{userStats.totalQuizzesTaken || 0} Completed</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#141A14] border border-[#222E22] flex items-center gap-3">
                <BarChart3 className="w-5 h-5 text-[#C084FC]" />
                <div>
                  <span className="text-[10px] text-[#8E928E] font-bold block">Today's Goal</span>
                  <span className="font-extrabold text-[#E8EAE8] text-sm">{userStats.todayStudyMinutes || 15} / {userStats.dailyStudyMinutesGoal || 20} Mins</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Fixed Bottom / Desktop Central Navigation Bar with 3 Main Sections */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#121712]/95 backdrop-blur-xl border-t border-[#222E22] py-2 px-4 shadow-2xl">
        <div className="max-w-md mx-auto flex items-center justify-around gap-2">
          {[
            { id: 'decks', label: 'Decks / Sets', icon: Layers },
            { id: 'studio', label: 'AI Studio', icon: Sparkles },
            { id: 'tutor', label: 'AI Tutor', icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id as any)}
                className={`flex-1 py-2 px-3 rounded-2xl text-xs font-black transition-all flex flex-col items-center gap-1 cursor-pointer ${
                  isActive
                    ? 'bg-[#1F2E20] text-[#38EF7D] border border-[#38EF7D]/40 shadow-lg shadow-[#38EF7D]/10'
                    : 'text-[#8E928E] hover:text-[#E8EAE8] hover:bg-[#182018]'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#38EF7D]' : ''}`} />
                <span className="text-[11px] leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
