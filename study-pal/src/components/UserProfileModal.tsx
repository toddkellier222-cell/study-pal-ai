import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, UserPlan, UserStats } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { deleteUserAccount } from '../utils/storage';
import {
  User,
  Mail,
  X,
  Globe,
  LogOut,
  ShieldCheck,
  Check,
  ChevronDown,
  Crown,
  BookOpen,
  Award,
  Sparkles,
  Edit2,
  Save,
  Trash2,
  AlertTriangle,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  userPlan: UserPlan;
  userStats: UserStats;
  onUpdateProfile: (updated: UserProfile) => void;
  onLogout: () => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

const SUPPORTED_LANGUAGES = [
  'English',
  'Spanish',
  'French',
  'German',
  'Mandarin Chinese',
  'Japanese',
  'Portuguese',
  'Italian',
  'Korean',
  'Arabic',
];

export const UserProfileModal: React.FC<Props> = ({
  isOpen,
  onClose,
  userProfile,
  userPlan,
  userStats,
  onUpdateProfile,
  onLogout,
  isDarkMode,
  onToggleDarkMode,
}) => {
  const { currentLanguage, setLanguage, t } = useLanguage();
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState(userProfile.name);
  const [selectedLanguage, setSelectedLanguage] = useState(userProfile.preferredLanguage || currentLanguage || 'English');
  const [isSaved, setIsSaved] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  const handleDeleteAccountAction = () => {
    deleteUserAccount(userProfile.id);
    onLogout();
    onClose();
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setIsLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!isOpen) return null;

  const handleSaveName = () => {
    if (!editedName.trim()) return;
    const updated = { ...userProfile, name: editedName.trim(), preferredLanguage: selectedLanguage };
    onUpdateProfile(updated);
    setIsEditingName(false);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleLanguageChange = (lang: string) => {
    setSelectedLanguage(lang);
    setLanguage(lang);
    const updated = { ...userProfile, preferredLanguage: lang };
    onUpdateProfile(updated);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-[#0F110F]/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-lg bg-[#161916] border border-[#2D322D] rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden">
        {/* Glow ambient background */}
        <div className="absolute -bottom-20 -left-20 w-48 h-48 bg-[#8BA888]/15 rounded-full blur-3xl pointer-events-none" />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="absolute top-4 right-4 p-2 rounded-full text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#232823] transition-colors z-30 cursor-pointer"
          title="Close"
          aria-label="Close"
        >
          <X className="w-5 h-5 pointer-events-none" />
        </button>

        {/* User Profile Card Header */}
        <div className="flex items-center gap-4 relative z-10 border-b border-[#2D322D] pb-5">
          <div className="relative group">
            <input
              type="file"
              id="avatar-upload"
              className="hidden"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onloadend = () => {
                    const updated = { ...userProfile, avatarUrl: reader.result as string };
                    onUpdateProfile(updated);
                    setIsSaved(true);
                    setTimeout(() => setIsSaved(false), 2000);
                  };
                  reader.readAsDataURL(file);
                }
              }}
            />
            <label htmlFor="avatar-upload" className="cursor-pointer block relative">
              <img
                src={
                  userProfile.avatarUrl ||
                  `https://ui-avatars.com/api/?name=${encodeURIComponent(userProfile.name)}&background=8BA888&color=0F110F&bold=true`
                }
                alt={userProfile.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-[#8BA888] shadow-md group-hover:opacity-75 transition-opacity"
              />
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="bg-[#0F110F]/60 p-1.5 rounded-lg text-[#E8EAE8]">
                  <Edit2 className="w-4 h-4" />
                </div>
              </div>
            </label>
            <span className="absolute -bottom-1 -right-1 p-1 bg-[#8BA888] text-[#0F110F] rounded-lg shadow pointer-events-none">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              {isEditingName ? (
                <div className="flex items-center gap-1.5 flex-1">
                  <input
                    type="text"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    className="bg-[#0F110F] border border-[#8BA888] rounded-lg px-2.5 py-1 text-sm text-[#E8EAE8] font-bold focus:outline-none w-full"
                  />
                  <button
                    onClick={handleSaveName}
                    className="p-1.5 rounded-lg bg-[#8BA888] text-[#0F110F] font-bold hover:bg-[#A1BF9E]"
                  >
                    <Save className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-lg font-extrabold text-[#E8EAE8] truncate">
                    {userProfile.name}
                  </h3>
                  <button
                    onClick={() => setIsEditingName(true)}
                    className="p-1 rounded text-[#A8AAA8] hover:text-[#8BA888] transition-colors"
                    title="Edit Name"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>

            <p className="text-xs text-[#A8AAA8] truncate mt-0.5">{userProfile.email}</p>

            <div className="flex items-center gap-2 mt-2">
              <span className="px-2 py-0.5 rounded-md bg-[#232823] border border-[#3E4A3E] text-[10px] font-bold text-[#8BA888] uppercase tracking-wider flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                {userProfile.provider === 'google'
                  ? 'Google SSO'
                  : userProfile.provider === 'apple'
                  ? 'Apple SSO'
                  : 'Email Account'}
              </span>

              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 ${
                  userPlan.tier === 'premium'
                    ? 'bg-[#38332D] text-[#C0A080] border border-[#C0A080]/30'
                    : 'bg-[#232823] text-[#A8AAA8] border border-[#2D322D]'
                }`}
              >
                <Crown className="w-3 h-3" />
                {userPlan.tier === 'premium' ? 'Pro Member' : 'Free Plan'}
              </span>
            </div>
          </div>
        </div>

        {isSaved && (
          <div className="p-2.5 rounded-xl bg-[#1C281C] border border-[#3E5C3E] text-xs text-[#A8E8A8] flex items-center justify-center gap-2 font-semibold">
            <Check className="w-4 h-4 text-[#8BA888]" />
            <span>Profile settings saved successfully!</span>
          </div>
        )}

        {/* Account Stats Quick Grid */}
        <div className="grid grid-cols-3 gap-3 bg-[#0F110F] p-3.5 rounded-2xl border border-[#2D322D] text-center">
          <div>
            <span className="text-lg font-extrabold text-[#E8EAE8]">Lvl {userStats.level}</span>
            <p className="text-[10px] text-[#A8AAA8] uppercase font-bold tracking-wider">
              {userStats.xp} XP
            </p>
          </div>
          <div>
            <span className="text-lg font-extrabold text-[#E8EAE8]">
              {userStats.totalCardsMastered}
            </span>
            <p className="text-[10px] text-[#A8AAA8] uppercase font-bold tracking-wider">
              Cards Mastered
            </p>
          </div>
          <div>
            <span className="text-lg font-extrabold text-[#E8EAE8]">
              {userStats.totalQuizzesTaken}
            </span>
            <p className="text-[10px] text-[#A8AAA8] uppercase font-bold tracking-wider">
              Quizzes
            </p>
          </div>
        </div>

        {/* User Preferences & Settings */}
        <div className="space-y-4 relative z-10">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#A8AAA8]">
            {t('accountPreferences')}
          </h4>

          {/* Language Selector */}
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#0F110F] border border-[#2D322D]">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-[#8BA888]" />
              <div>
                <span className="text-xs font-bold text-[#E8EAE8]">{t('appLanguage')}</span>
                <p className="text-[10px] text-[#A8AAA8]">{t('preferredLanguageSub')}</p>
              </div>
            </div>

            {/* Custom Language Dropdown */}
            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => setIsLangOpen(!isLangOpen)}
                className="bg-[#161916] hover:bg-[#1C201C] border border-[#2D322D] hover:border-[#3E4A3E] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl px-3.5 py-1.5 text-xs text-[#E8EAE8] font-semibold flex items-center gap-2 transition-all cursor-pointer shadow-sm"
              >
                <span>{selectedLanguage}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#A8AAA8] transition-transform duration-200 ${isLangOpen ? 'rotate-180 text-[#8BA888]' : ''}`} />
              </button>

              <AnimatePresence>
                {isLangOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 4, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 top-full z-50 mt-1 max-h-52 overflow-y-auto min-w-[160px] bg-[#121612]/95 backdrop-blur-xl border border-[#3E4A3E] rounded-2xl shadow-2xl p-1.5 space-y-1 custom-scrollbar"
                  >
                    {SUPPORTED_LANGUAGES.map((lang) => {
                      const isSelected = selectedLanguage === lang;
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => {
                            handleLanguageChange(lang);
                            setIsLangOpen(false);
                          }}
                          className={`w-full px-3 py-1.5 rounded-xl text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#1C2C1C] border border-[#8BA888]/40 text-[#E8EAE8] font-bold shadow'
                              : 'text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#1A201A]'
                          }`}
                        >
                          <span>{lang}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#8BA888]" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Delete Account Danger Zone */}
          {!showDeleteConfirm ? (
            <div className="flex items-center justify-between p-3.5 rounded-2xl bg-[#1A0F0F] border border-[#3A1E1E]">
              <div className="flex items-center gap-2.5">
                <Trash2 className="w-4 h-4 text-[#EF4444]" />
                <div>
                  <span className="text-xs font-bold text-[#FCA5A5]">Delete Account</span>
                  <p className="text-[10px] text-[#A8AAA8]">
                    Permanently delete account & erase all study data
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-3.5 py-1.5 rounded-xl bg-[#2D1616] hover:bg-[#3D1A1A] border border-[#5A2424] text-xs font-extrabold text-[#EF4444] transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-4 rounded-2xl bg-[#210D0D] border-2 border-[#EF4444] space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
                <div>
                  <h5 className="text-xs font-black text-[#FCA5A5] uppercase tracking-wider">
                    Permanently Delete Account?
                  </h5>
                  <p className="text-[11px] text-[#D1A5A5] leading-relaxed mt-1">
                    This will permanently wipe your account and all associated flashcards, study decks, quizzes, and AI coach history. You can register a brand new account with <strong>{userProfile.email}</strong> anytime.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3 py-1.5 rounded-xl bg-[#2D1E1E] hover:bg-[#3D2828] text-xs font-bold text-[#D1A5A5] border border-[#4A2D2D] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAccountAction}
                  className="px-3.5 py-1.5 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-xs font-black text-[#0F110F] shadow-lg transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Yes, Delete Everything</span>
                </button>
              </div>
            </motion.div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="pt-2 border-t border-[#2D322D] flex items-center justify-between relative z-10">
          <span className="text-[10px] text-[#737873]">{t('memberSince')} {userProfile.joinedDate}</span>

          <button
            onClick={() => {
              onLogout();
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[#2D1A1A] hover:bg-[#3D2020] border border-[#5A2828] text-xs font-bold text-[#E8A8A8] transition-all flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('signOut')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
