import React, { useState } from 'react';
import { motion } from 'motion/react';
import { UserProfile } from '../types';
import {
  registerAccount,
  authenticateAccount,
  generatePasswordResetCode,
  verifyAndResetPassword,
  findAccountByEmail,
} from '../utils/storage';
import { User, Mail, Lock, X, CheckCircle2, Shield, Sparkles, ArrowRight, KeyRound, AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (profile: UserProfile) => void;
}

type AuthMode = 'signup' | 'login' | 'forgot' | 'reset';

export const AuthModal: React.FC<Props> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [mode, setMode] = useState<AuthMode>('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Forgot / Reset state
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetSuccessMessage, setResetSuccessMessage] = useState('');

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [ssoProvider, setSsoProvider] = useState<'google' | 'apple' | null>(null);
  const [ssoEmail, setSsoEmail] = useState('');
  const [ssoName, setSsoName] = useState('');

  if (!isOpen) return null;

  // Password strength logic
  const getPasswordStrength = (pwd: string) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-transparent' };
    if (pwd.length < 6) return { score: 1, label: 'Too short (min 6 chars)', color: 'bg-red-500' };
    
    let score = 1;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd) && /[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score === 1) return { score, label: 'Weak', color: 'bg-amber-500' };
    if (score === 2) return { score, label: 'Fair', color: 'bg-yellow-400' };
    if (score === 3) return { score, label: 'Good', color: 'bg-emerald-400' };
    return { score, label: 'Very Strong', color: 'bg-[#8BA888]' };
  };

  const strength = getPasswordStrength(mode === 'reset' ? newPassword : password);

  const handleStartSSO = (provider: 'google' | 'apple') => {
    setError('');
    if (email.trim()) {
      setSsoEmail(email.trim());
      setSsoName(name.trim() || email.split('@')[0]);
    }
    setSsoProvider(provider);
  };

  const handleCompleteSSO = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const targetEmail = ssoEmail.trim() || email.trim();
    if (!targetEmail || !targetEmail.includes('@')) {
      setError(`Please enter a valid ${ssoProvider === 'google' ? 'Google' : 'Apple'} account email.`);
      return;
    }

    const userName = ssoName.trim() || name.trim() || targetEmail.split('@')[0];
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      try {
        // Authenticate or auto-register SSO account in local vault
        let user: UserProfile;
        const existing = findAccountByEmail(targetEmail);
        if (existing) {
          user = authenticateAccount(targetEmail, '', ssoProvider!);
        } else {
          user = registerAccount(userName, targetEmail, `sso_${Math.random()}`, ssoProvider!);
        }
        onLoginSuccess(user);
        onClose();
      } catch (err: any) {
        setError(err.message || 'Failed to authenticate via SSO.');
      }
    }, 600);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetSuccessMessage('');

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
      if (password !== confirmPassword) {
        setError('Passwords do not match. Please re-type your password.');
        return;
      }

      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        try {
          const user = registerAccount(name, email, password, 'email');
          onLoginSuccess(user);
          onClose();
        } catch (err: any) {
          setError(err.message || 'Registration failed.');
        }
      }, 600);
    } else if (mode === 'login') {
      if (!password) {
        setError('Please enter your account password.');
        return;
      }

      setIsLoading(true);
      setTimeout(() => {
        setIsLoading(false);
        try {
          const user = authenticateAccount(email, password, 'email');
          onLoginSuccess(user);
          onClose();
        } catch (err: any) {
          setError(err.message || 'Authentication failed.');
        }
      }, 600);
    }
  };

  const handleRequestResetCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Please enter your registered account email.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      try {
        const res = generatePasswordResetCode(email);
        setEmail(res.email);
        setMode('reset');

        // Dispatch automated reset email to user via Resend
        fetch('/api/auth/send-password-reset-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: res.email,
            name: res.name,
            code: res.code,
          }),
        }).catch((err) => {
          console.warn('Automated reset email dispatch error:', err);
        });
      } catch (err: any) {
        setError(err.message || 'Failed to generate reset code.');
      }
    }, 600);
  };

  const handleConfirmResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!resetCode.trim()) {
      setError('Please enter the 6-digit security code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('New passwords do not match.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      try {
        verifyAndResetPassword(email, resetCode, newPassword);
        setResetSuccessMessage('Your password has been reset securely! You can now sign in with your new password.');
        setPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
        setResetCode('');
        setMode('login');
      } catch (err: any) {
        setError(err.message || 'Failed to reset password.');
      }
    }, 600);
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-[#0F110F]/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-md bg-[#161916] border border-[#2D322D] rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden">
        {/* Glow ambient background */}
        <div className="absolute -top-20 -right-20 w-48 h-48 bg-[#8BA888]/15 rounded-full blur-3xl pointer-events-none" />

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

        {/* Header */}
        <div className="text-center space-y-2 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-[#232823] border border-[#3E4A3E] text-[#8BA888] flex items-center justify-center mx-auto shadow-inner">
            {mode === 'forgot' || mode === 'reset' ? (
              <KeyRound className="w-6 h-6" />
            ) : (
              <User className="w-6 h-6" />
            )}
          </div>
          <h2 className="text-2xl font-extrabold text-[#E8EAE8]">
            {ssoProvider
              ? `Sign in with ${ssoProvider === 'google' ? 'Google' : 'Apple'}`
              : mode === 'signup'
              ? 'Create Your Account'
              : mode === 'forgot'
              ? 'Reset Account Password'
              : mode === 'reset'
              ? 'Security Verification'
              : 'Welcome Back'}
          </h2>
          <p className="text-xs text-[#A8AAA8]">
            {ssoProvider
              ? `Enter your ${ssoProvider === 'google' ? 'Google' : 'Apple'} email to connect your account.`
              : mode === 'signup'
              ? 'Your study decks, AI chats, flashcards & progress stay safely isolated to your private account.'
              : mode === 'forgot'
              ? 'Enter your registered email address to receive a secure 6-digit password reset code.'
              : mode === 'reset'
              ? 'Enter the 6-digit reset code and choose a new password at least 6 characters long.'
              : 'Sign in to access your saved study sets, AI tutor history, and personal progress.'}
          </p>
        </div>

        {resetSuccessMessage && (
          <div className="p-3.5 rounded-2xl bg-[#1A2D1F] border border-[#2E5A36] text-xs text-[#A8E8B8] flex items-start gap-2.5 shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-[#8BA888] shrink-0 mt-0.5" />
            <span>{resetSuccessMessage}</span>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#2D1A1A] border border-[#5A2828] text-xs text-[#E8A8A8] flex items-start gap-2.5 shadow-sm">
            <AlertCircle className="w-4 h-4 text-[#E8A8A8] shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {ssoProvider ? (
          /* SSO Account Input Prompt Form */
          <form onSubmit={handleCompleteSSO} className="space-y-4 relative z-10">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                {ssoProvider === 'google' ? 'Google Email' : 'Apple ID Email'}
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder={ssoProvider === 'google' ? 'yourname@gmail.com' : 'yourname@icloud.com'}
                  value={ssoEmail}
                  onChange={(e) => setSsoEmail(e.target.value)}
                  className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                />
                <Mail className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                Your Full Name
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="e.g. Jane Doe"
                  value={ssoName}
                  onChange={(e) => setSsoName(e.target.value)}
                  className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                />
                <User className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-2xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-extrabold text-xs shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
              >
                {isLoading ? (
                  <span>Authenticating Vault...</span>
                ) : (
                  <>
                    <span>Confirm & Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSsoProvider(null);
                  setError('');
                }}
                className="w-full py-2 text-xs font-semibold text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors cursor-pointer"
              >
                ← Choose another sign-in method
              </button>
            </div>
          </form>
        ) : mode === 'forgot' ? (
          /* FORGOT PASSWORD FORM */
          <form onSubmit={handleRequestResetCode} className="space-y-4 relative z-10">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                Account Email
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="you@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                />
                <Mail className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-extrabold text-xs shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
            >
              {isLoading ? (
                <span>Generating Security Code...</span>
              ) : (
                <>
                  <span>Send Security Reset Code</span>
                  <KeyRound className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className="text-xs font-semibold text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors cursor-pointer"
              >
                ← Return to Sign In
              </button>
            </div>
          </form>
        ) : mode === 'reset' ? (
          /* RESET PASSWORD VERIFICATION FORM */
          <form onSubmit={handleConfirmResetPassword} className="space-y-4 relative z-10">
            <div className="p-3.5 rounded-2xl bg-[#1C2C1D] border border-[#38EF7D]/40 space-y-2 text-xs text-[#E8EAE8]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[#38EF7D] font-bold text-[11px] uppercase tracking-wider">
                  <Mail className="w-4 h-4" />
                  <span>Verification Email Sent</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = generatePasswordResetCode(email);
                    fetch('/api/auth/send-verification-email', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ email: res.email, name: res.name, code: res.code }),
                    });
                    setResetSuccessMessage('Verification email resent! Please check your inbox and Spam folder.');
                  }}
                  className="text-[10px] text-[#38EF7D] hover:underline font-bold cursor-pointer"
                >
                  Resend Email Code
                </button>
              </div>
              <p className="text-[11px] text-[#A8AAA8] leading-relaxed">
                We sent a 6-digit security verification code to <strong className="text-[#E8EAE8]">{email}</strong>. Please check your email inbox (and spam/junk folder) and enter it below to reset your password.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                6-Digit Security Verification Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={6}
                  placeholder="e.g. 123456"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] font-mono tracking-wider placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                />
                <Shield className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                New Password (minimum 6 characters)
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                />
                <Lock className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                />
                <Lock className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 rounded-2xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-extrabold text-xs shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
            >
              {isLoading ? (
                <span>Updating Password...</span>
              ) : (
                <>
                  <span>Save New Password & Sign In</span>
                  <CheckCircle2 className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError('');
                }}
                className="text-xs font-semibold text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors cursor-pointer"
              >
                ← Re-request Code
              </button>
            </div>
          </form>
        ) : (
          /* SIGN IN / SIGN UP FORM */
          <>
            {/* SSO Buttons */}
            <div className="space-y-2.5 relative z-10">
              <button
                type="button"
                onClick={() => handleStartSSO('google')}
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#232823] hover:bg-[#2D352D] border border-[#3E4A3E] text-xs font-bold text-[#E8EAE8] transition-all flex items-center justify-center gap-3 shadow-sm hover:border-[#8BA888]/50 cursor-pointer"
              >
                {/* Google Icon SVG */}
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
                onClick={() => handleStartSSO('apple')}
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#232823] hover:bg-[#2D352D] border border-[#3E4A3E] text-xs font-bold text-[#E8EAE8] transition-all flex items-center justify-center gap-3 shadow-sm hover:border-[#8BA888]/50 cursor-pointer"
              >
                {/* Apple Icon SVG */}
                <svg className="w-4 h-4 fill-current text-[#E8EAE8]" viewBox="0 0 170 170">
                  <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.83.13-9.76-1.92-14.81-6.14-3.48-2.89-7.39-7.64-11.75-14.25-6.86-10.37-12.24-21.84-16.14-34.42-3.9-12.58-5.85-24.32-5.85-35.2 0-14.61 3.66-26.68 10.98-36.23 7.32-9.54 16.59-14.4 27.81-14.57 4.96 0 10.22 1.25 15.79 3.75 5.57 2.5 9.53 3.75 11.88 3.75 2.12 0 6.13-1.3 12.03-3.89 5.91-2.6 11.02-3.83 15.35-3.69 11.05.5 20.08 4.54 27.09 12.13-10.12 6.13-15.06 14.69-14.82 25.68.25 8.7 3.66 16.03 10.22 21.99 6.57 5.96 14.34 9.17 23.32 9.63-2.31 6.84-5.32 13.82-9.03 20.93zm-32.96-103.53c0-6.19 2.25-12.13 6.74-17.82 4.5-5.69 10.15-9.14 16.96-10.35.38 1.13.57 2.31.57 3.55 0 6.12-2.27 12.07-6.8 17.85-4.54 5.78-10.18 9.15-16.93 10.11-.25-1.12-.54-2.23-.54-3.34z" />
                </svg>
                <span>Continue with Apple</span>
              </button>
            </div>

            <div className="flex items-center gap-3 relative z-10">
              <div className="flex-1 h-[1px] bg-[#2D322D]" />
              <span className="text-[10px] text-[#A8AAA8] font-bold uppercase tracking-widest">
                or with email
              </span>
              <div className="flex-1 h-[1px] bg-[#2D322D]" />
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
              {mode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="e.g. Alex Rivera"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                    />
                    <User className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="you@domain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                  />
                  <Mail className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                      }}
                      className="text-[10px] text-[#8BA888] font-semibold hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                  />
                  <Lock className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
                </div>

                {/* Password Strength Indicator for Signup */}
                {mode === 'signup' && password.length > 0 && (
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-[#A8AAA8]">Strength:</span>
                      <span className="font-bold text-[#E8EAE8]">{strength.label}</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#232823] rounded-full overflow-hidden flex gap-1 p-0.5">
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 1 ? strength.color : 'bg-transparent'}`} />
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 2 ? strength.color : 'bg-transparent'}`} />
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 3 ? strength.color : 'bg-transparent'}`} />
                      <div className={`h-full flex-1 rounded-full ${strength.score >= 4 ? strength.color : 'bg-transparent'}`} />
                    </div>
                  </div>
                )}
              </div>

              {mode === 'signup' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-[#0F110F] border border-[#2D322D] rounded-xl pl-9 pr-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#8BA888]"
                    />
                    <Lock className="w-4 h-4 text-[#737873] absolute left-3 top-3" />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-2xl bg-[#8BA888] hover:bg-[#A1BF9E] text-[#0F110F] font-extrabold text-xs shadow-lg transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
              >
                {isLoading ? (
                  <span>Authenticating...</span>
                ) : (
                  <>
                    <span>{mode === 'signup' ? 'Create Secure Account' : 'Sign In'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Security Badge */}
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-[#A8AAA8]">
              <Shield className="w-3.5 h-3.5 text-[#8BA888]" />
              <span>Encrypted local account vault & private data isolation</span>
            </div>

            {/* Footer Toggle */}
            <div className="text-center text-xs text-[#A8AAA8] pt-2 border-t border-[#2D322D] relative z-10">
              {mode === 'signup' ? (
                <p>
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className="text-[#8BA888] font-bold hover:underline cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
              ) : (
                <p>
                  Don't have an account yet?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    className="text-[#8BA888] font-bold hover:underline cursor-pointer"
                  >
                    Create Account
                  </button>
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

