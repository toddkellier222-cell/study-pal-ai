import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../types';
import {
  registerAccount,
  authenticateAccount,
  findAccountByEmail,
  migrateGuestDataToUser,
} from '../utils/storage';
import {
  Sparkles,
  X,
  Mail,
  Lock,
  User,
  ShieldCheck,
  CheckCircle2,
  Flame,
  Cloud,
  Smartphone,
  ArrowRight,
  Bookmark,
  Award,
} from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (profile: UserProfile, isNewRegistration?: boolean) => void;
  deckTitle?: string;
  triggerReason?: string; // e.g., 'completed_session' | 'save_deck' | 'streak_save' | 'second_generation'
}

export const SoftSignupModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onLoginSuccess,
  deckTitle,
  triggerReason = 'completed_session',
}) => {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleSSO = (provider: 'google' | 'apple') => {
    setError('');
    const ssoEmail = email.trim() || `user_${Math.floor(1000 + Math.random() * 9000)}@gmail.com`;
    const ssoName = name.trim() || (email ? email.split('@')[0] : `${provider === 'google' ? 'Google' : 'Apple'} Scholar`);

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      try {
        let user: UserProfile;
        const existing = findAccountByEmail(ssoEmail);
        if (existing) {
          user = authenticateAccount(ssoEmail, '', provider);
        } else {
          user = registerAccount(ssoName, ssoEmail, `sso_${Math.random()}`, provider);
        }
        
        // Migrate guest data to account
        migrateGuestDataToUser(user.id);
        onLoginSuccess(user, true);
        onClose();
      } catch (err: any) {
        setError(err.message || 'Failed to authenticate via SSO.');
      }
    }, 500);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return;
      }

      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        try {
          const user = registerAccount(name, email, password, 'email');
          // Migrate guest data to new account
          migrateGuestDataToUser(user.id);
          onLoginSuccess(user, true);
          onClose();
        } catch (err: any) {
          setError(err.message || 'Registration failed.');
        }
      }, 500);
    } else {
      if (!password) {
        setError('Please enter your password.');
        return;
      }

      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        try {
          const user = authenticateAccount(email, password, 'email');
          // Migrate guest data to account
          migrateGuestDataToUser(user.id);
          onLoginSuccess(user, false);
          onClose();
        } catch (err: any) {
          setError(err.message || 'Login failed.');
        }
      }, 500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0F110F]/85 backdrop-blur-md flex items-center justify-center p-4 custom-scrollbar overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="bg-[#161916] border border-[#3E4A3E] rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative overflow-hidden my-8"
      >
        {/* Background glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-[#8BA888]/20 to-transparent rounded-full blur-3xl pointer-events-none" />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl bg-[#232823] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D322D] transition-colors z-10"
          title="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-6 relative z-10">
          {/* Header & Context Notice */}
          <div className="space-y-3 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1C2C1C] border border-[#4A7246] text-[#8BA888] text-xs font-bold uppercase tracking-wider shadow-sm">
              <Sparkles className="w-3.5 h-3.5 fill-[#8BA888]" />
              <span>Value Retention · Free Account</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-serif text-[#E8EAE8] leading-tight">
              {deckTitle ? (
                <>Save <span className="text-[#8BA888] italic">"{deckTitle}"</span> & Track Mastery</>
              ) : (
                <>Save Your Study Set & Progress</>
              )}
            </h2>

            <p className="text-xs sm:text-sm text-[#A8AAA8] leading-relaxed font-medium">
              You just experienced a zero-friction study session! Sign up free in 1 tap to save your generated cards, maintain your daily streak, and sync across devices.
            </p>
          </div>

          {/* Value Retention Feature Bullets */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#0F110F] border border-[#2D322D]">
            <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 p-2">
              <Cloud className="w-4 h-4 text-[#8BA888] shrink-0" />
              <div>
                <span className="text-xs font-bold text-[#E8EAE8] block">Cloud Save</span>
                <span className="text-[10px] text-[#8E928E] leading-tight block">Never lose decks</span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 p-2">
              <Flame className="w-4 h-4 text-[#C0A080] shrink-0" />
              <div>
                <span className="text-xs font-bold text-[#E8EAE8] block">Streak & XP</span>
                <span className="text-[10px] text-[#8E928E] leading-tight block">Track study growth</span>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-start gap-2 sm:gap-1 p-2">
              <Smartphone className="w-4 h-4 text-[#8DA2FF] shrink-0" />
              <div>
                <span className="text-xs font-bold text-[#E8EAE8] block">Cross-Device</span>
                <span className="text-[10px] text-[#8E928E] leading-tight block">Phone & desktop</span>
              </div>
            </div>
          </div>

          {/* 1-Tap SSO Options */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => handleSSO('google')}
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-[#1C201C] hover:bg-[#232B23] border border-[#3E4A3E] text-xs font-bold text-[#E8EAE8] flex items-center justify-center gap-3 transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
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
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              onClick={() => handleSSO('apple')}
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-[#1C201C] hover:bg-[#232B23] border border-[#3E4A3E] text-xs font-bold text-[#E8EAE8] flex items-center justify-center gap-3 transition-colors shadow-sm"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 170 170">
                <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-5.01.12-9.87-1.92-14.58-6.13-3.23-2.88-7.14-7.66-11.75-14.35-6.53-9.51-11.66-19.83-15.39-30.98-3.73-11.15-5.6-21.95-5.6-32.4 0-14.28 3.59-26.17 10.77-35.68 7.18-9.51 16.31-14.38 27.38-14.61 4.71 0 9.77 1.12 15.18 3.35 5.42 2.23 9.4 3.35 11.95 3.35 2.12 0 6.13-1.12 12.02-3.35 5.89-2.23 10.78-3.29 14.67-3.18 10.13.47 18.36 4.12 24.68 10.95-10.72 6.48-15.96 15.54-15.73 27.18.24 9.19 3.65 16.85 10.25 22.98 6.6 6.13 14.48 9.66 23.64 10.6-2.12 6.36-4.83 12.49-8.13 18.38zM119.22 31.84c0-7.07 2.53-13.8 7.6-20.19 5.07-6.39 11.38-10.37 18.94-11.95.82 8.36-1.59 15.8-7.24 22.31-5.65 6.51-12.25 10.25-19.8 11.22-.12-.47-.5-1.39-.5-1.39z" />
              </svg>
              <span>Continue with Apple</span>
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#2D322D] w-full" />
            <span className="bg-[#161916] px-3 text-[10px] font-bold text-[#8E928E] uppercase tracking-wider absolute">
              or create email account
            </span>
          </div>

          {/* Registration / Login Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div className="relative">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0F110F] border border-[#2D322D] focus:border-[#8BA888] text-xs text-[#E8EAE8] placeholder-[#6E726E] outline-none"
                />
                <User className="w-4 h-4 text-[#8E928E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            )}

            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0F110F] border border-[#2D322D] focus:border-[#8BA888] text-xs text-[#E8EAE8] placeholder-[#6E726E] outline-none"
              />
              <Mail className="w-4 h-4 text-[#8E928E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>

            <div className="relative">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Create Password (min 6 chars)' : 'Password'}
                className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#0F110F] border border-[#2D322D] focus:border-[#8BA888] text-xs text-[#E8EAE8] placeholder-[#6E726E] outline-none"
              />
              <Lock className="w-4 h-4 text-[#8E928E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#2D1A1A] border border-[#5A2828] text-xs text-[#E8A8A8]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 rounded-2xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-extrabold text-xs shadow-lg transition-colors flex items-center justify-center gap-2"
            >
              <span>{mode === 'signup' ? 'Create Free Account & Save Deck' : 'Sign In & Migrate Deck'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Toggle mode + Soft escape */}
          <div className="space-y-2 text-center pt-1 border-t border-[#2D322D]">
            <button
              type="button"
              onClick={() => {
                setError('');
                setMode(mode === 'signup' ? 'login' : 'signup');
              }}
              className="text-xs text-[#A8AAA8] hover:text-[#E8EAE8] font-medium transition-colors"
            >
              {mode === 'signup' ? 'Already have an account? Sign In' : "Don't have an account? Sign Up Free"}
            </button>

            <div>
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] text-[#8E928E] hover:text-[#A8AAA8] underline underline-offset-4 transition-colors"
              >
                Continue in Guest Mode (stored locally on this browser)
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
