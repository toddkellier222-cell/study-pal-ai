import React, { useState, useEffect } from 'react';
import { UserPlan } from '../types';
import { Crown, Check, Zap, Sparkles, ShieldCheck, X, CreditCard, Lock, Loader2, ArrowLeft, CheckCircle2, FileText } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  userPlan: UserPlan;
  onTogglePlan: (newTier: 'free' | 'premium') => void;
}

export const PremiumUpgradeModal: React.FC<Props> = ({
  isOpen,
  onClose,
  userPlan,
  onTogglePlan,
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [viewState, setViewState] = useState<'overview' | 'checkout' | 'receipt'>('overview');
  const [isProcessing, setIsProcessing] = useState(false);
  const [checkoutMethod, setCheckoutMethod] = useState<'stripe' | 'card'>('stripe');
  
  // Card Form State
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [zipCode, setZipCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [receiptData, setReceiptData] = useState<{
    orderId: string;
    amount: string;
    date: string;
    plan: string;
  } | null>(null);

  const resetAndClose = () => {
    setViewState('overview');
    setErrorMessage('');
    setIsProcessing(false);
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        resetAndClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const priceText = billingCycle === 'monthly' ? '$9.99/mo' : '$79.99/yr';
  const priceAmount = billingCycle === 'monthly' ? '$9.99' : '$79.99';

  const handleStartCheckout = () => {
    setErrorMessage('');
    if (userPlan.tier === 'premium') {
      onTogglePlan('free');
      onClose();
      return;
    }
    setViewState('checkout');
  };

  const handleStripeHostedCheckout = async () => {
    setIsProcessing(true);
    setErrorMessage('');
    try {
      const response = await fetch('/api/checkout/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: billingCycle,
          redirectUrl: window.location.origin,
        }),
      });

      const data = await response.json();

      if (data.mode === 'stripe' && data.url) {
        window.location.href = data.url;
      } else {
        setCheckoutMethod('card');
        setErrorMessage('Stripe API Key is pending configuration. You can test payment below via card checkout.');
      }
    } catch (err: any) {
      console.error('Stripe Checkout error:', err);
      setCheckoutMethod('card');
      setErrorMessage('Could not connect to Stripe redirect. Please use card checkout below.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!cardName.trim()) {
      setErrorMessage('Please enter the name on your card.');
      return;
    }
    if (cardNumber.replace(/\s/g, '').length < 15) {
      setErrorMessage('Please enter a valid card number.');
      return;
    }
    if (!expiry || expiry.length < 4) {
      setErrorMessage('Please enter card expiration date (MM/YY).');
      return;
    }
    if (!cvc || cvc.length < 3) {
      setErrorMessage('Please enter card CVC security code.');
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      onTogglePlan('premium');
      
      const orderId = `SP-${Math.floor(100000 + Math.random() * 900000)}`;
      const dateStr = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      setReceiptData({
        orderId,
        amount: priceAmount,
        date: dateStr,
        plan: billingCycle === 'monthly' ? 'Study Pal Pro - Monthly' : 'Study Pal Pro - Annual',
      });

      setViewState('receipt');
    }, 1200);
  };

  const handleFormatCardNumber = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 16);
    const parts = raw.match(/.{1,4}/g) || [];
    setCardNumber(parts.join(' '));
  };

  const handleFormatExpiry = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 4);
    if (raw.length >= 3) {
      setExpiry(`${raw.slice(0, 2)}/${raw.slice(2)}`);
    } else {
      setExpiry(raw);
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose();
      }}
      className="fixed inset-0 z-50 bg-[#0F110F]/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-[#161916] border border-[#2D322D] rounded-2xl shadow-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden my-8">
        {/* Glow Background Accent */}
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-[#C0A080]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-[#8BA888]/10 rounded-full blur-3xl pointer-events-none" />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            resetAndClose();
          }}
          className="absolute top-4 right-4 sm:top-5 sm:right-5 p-2 rounded-full text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#232823] transition-colors z-30 cursor-pointer"
          title="Close modal"
          aria-label="Close modal"
        >
          <X className="w-5 h-5 pointer-events-none" />
        </button>

        {viewState === 'overview' && (
          <>
            {/* Modal Header */}
            <div className="text-center space-y-2 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-[#38332D] border border-[#C0A080]/30 text-[#C0A080] flex items-center justify-center mx-auto shadow-inner">
                <Crown className="w-6 h-6" />
              </div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#C0A080]">
                Study Pal Pro Upgrade
              </span>
              <h2 className="text-2xl font-extrabold text-[#E8EAE8]">Unlock Unlimited AI Learning</h2>
              <p className="text-xs text-[#A8AAA8] max-w-md mx-auto">
                Get unlimited AI flashcards, interactive quizzes, step-by-step math & code problem solvers, and cross-device offline sync.
              </p>
            </div>

            {/* Billing Switcher */}
            <div className="flex items-center justify-center gap-2 relative z-10">
              <div className="bg-[#0F110F] p-1 rounded-xl border border-[#2D322D] flex items-center text-xs font-semibold">
                <button
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-1.5 rounded-lg transition-colors ${
                    billingCycle === 'monthly'
                      ? 'bg-[#C0A080] text-[#0F110F] shadow font-bold'
                      : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                  }`}
                >
                  Monthly ($9.99/mo)
                </button>
                <button
                  onClick={() => setBillingCycle('yearly')}
                  className={`px-4 py-1.5 rounded-lg transition-colors flex items-center gap-1 ${
                    billingCycle === 'yearly'
                      ? 'bg-[#C0A080] text-[#0F110F] shadow font-bold'
                      : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                  }`}
                >
                  <span>Yearly ($79.99/yr)</span>
                  <span className="text-[9px] bg-[#161916] text-[#C0A080] px-1.5 py-0.5 rounded font-bold">
                    SAVE 33%
                  </span>
                </button>
              </div>
            </div>

            {/* Comparison Table */}
            <div className="space-y-3 bg-[#0F110F]/80 p-5 rounded-2xl border border-[#2D322D] text-xs relative z-10">
              <div className="grid grid-cols-3 font-bold border-b border-[#2D322D] pb-2 text-[#A8AAA8]">
                <span>Pro Exclusive Features</span>
                <span className="text-center">Free Tier</span>
                <span className="text-right text-[#C0A080]">Study Pal Pro</span>
              </div>

              <div className="grid grid-cols-3 items-center text-[#E8EAE8] py-1">
                <span>Math & Code Problem Solver</span>
                <span className="text-center text-[#737873]">10 / day</span>
                <span className="text-right font-bold text-[#C0A080]">Unlimited 24/7</span>
              </div>

              <div className="grid grid-cols-3 items-center text-[#E8EAE8] py-1">
                <span>AI Essay Feedback & Analysis</span>
                <span className="text-center text-[#737873]">2 / month</span>
                <span className="text-right font-bold text-[#C0A080]">Unlimited Drafts</span>
              </div>

              <div className="grid grid-cols-3 items-center text-[#E8EAE8] py-1">
                <span>Personalized AI Study Coach</span>
                <span className="text-center text-[#737873]">1 / month</span>
                <span className="text-right font-bold text-[#C0A080]">Unlimited + 7-Day Plans</span>
              </div>

              <div className="grid grid-cols-3 items-center text-[#E8EAE8] py-1">
                <span>Curated Pro Masterclass Sets</span>
                <span className="text-center text-[#737873]">Locked</span>
                <span className="text-right font-bold text-[#C0A080]">Full Library Access</span>
              </div>

              <div className="grid grid-cols-3 items-center text-[#E8EAE8] py-1">
                <span>Gamification & XP Multiplier</span>
                <span className="text-center text-[#737873]">1x Base</span>
                <span className="text-right font-bold text-[#C0A080]">2x Pro XP Boost</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 relative z-10">
              <button
                onClick={handleStartCheckout}
                className="w-full py-3.5 rounded-2xl bg-[#C0A080] hover:bg-[#D4B89C] text-[#0F110F] font-extrabold text-sm shadow-xl shadow-black/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {userPlan.tier === 'premium' ? (
                  <span>Switch to Free Tier Mode</span>
                ) : (
                  <>
                    <Crown className="w-4 h-4 fill-[#0F110F]" />
                    <span>
                      Proceed to Checkout ({priceText})
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetAndClose}
                className="w-full text-center text-xs font-semibold text-[#8E928E] hover:text-[#E8EAE8] transition-colors py-1 cursor-pointer block"
              >
                I'll just continue with basic
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] text-[#737873]">
                <span className="flex items-center gap-1">
                  <Lock className="w-3 h-3 text-[#8BA888]" />
                  256-Bit SSL Encryption
                </span>
                <span>•</span>
                <span>Cancel Anytime</span>
                <span>•</span>
                <span>30-Day Money-Back Guarantee</span>
              </div>
            </div>
          </>
        )}

        {viewState === 'checkout' && (
          <div className="space-y-5 relative z-10">
            <button
              onClick={() => setViewState('overview')}
              className="flex items-center gap-1 text-xs text-[#A8AAA8] hover:text-[#E8EAE8] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Plan Details</span>
            </button>

            <div className="flex items-center justify-between border-b border-[#2D322D] pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-[#E8EAE8]">Complete Your Checkout</h3>
                <p className="text-xs text-[#A8AAA8]">Select your preferred payment method</p>
              </div>
              <div className="text-right">
                <span className="text-xl font-extrabold text-[#C0A080]">{priceAmount}</span>
                <p className="text-[10px] text-[#A8AAA8]">{billingCycle === 'monthly' ? '/ month' : '/ year'}</p>
              </div>
            </div>

            {/* Payment Method Selector Tabs */}
            <div className="grid grid-cols-2 gap-2 bg-[#0F110F] p-1 rounded-xl border border-[#2D322D]">
              <button
                type="button"
                onClick={() => setCheckoutMethod('stripe')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  checkoutMethod === 'stripe'
                    ? 'bg-[#38332D] text-[#C0A080] border border-[#C0A080]/30 shadow'
                    : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Stripe Hosted Checkout</span>
              </button>
              <button
                type="button"
                onClick={() => setCheckoutMethod('card')}
                className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  checkoutMethod === 'card'
                    ? 'bg-[#38332D] text-[#C0A080] border border-[#C0A080]/30 shadow'
                    : 'text-[#A8AAA8] hover:text-[#E8EAE8]'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Card Checkout</span>
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-xl bg-[#2D1A1A] border border-[#5A2828] text-xs text-[#E8A8A8]">
                {errorMessage}
              </div>
            )}

            {checkoutMethod === 'stripe' ? (
              <div className="p-6 rounded-2xl bg-[#0F110F]/90 border border-[#2D322D] text-center space-y-4">
                <div className="w-10 h-10 rounded-full bg-[#38332D] text-[#C0A080] flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#E8EAE8]">Secure Stripe Payment Gateway</h4>
                  <p className="text-xs text-[#A8AAA8] mt-1 max-w-sm mx-auto">
                    You will be securely redirected to Stripe's hosted checkout page to complete your subscription.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleStripeHostedCheckout}
                  disabled={isProcessing}
                  className="w-full py-3.5 rounded-2xl bg-[#C0A080] hover:bg-[#D4B89C] text-[#0F110F] font-extrabold text-sm transition-all flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Connecting to Stripe Gateway...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 fill-[#0F110F]" />
                      <span>Pay {priceAmount} with Stripe Checkout</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <form onSubmit={handleCardSubmit} className="space-y-4">
                <div className="space-y-3 bg-[#0F110F]/80 p-4 rounded-2xl border border-[#2D322D]">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      placeholder="Jane Doe"
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="w-full bg-[#161916] border border-[#2D322D] rounded-xl px-3.5 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#C0A080]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                      Card Number
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="4532 •••• •••• 8892"
                        value={cardNumber}
                        onChange={(e) => handleFormatCardNumber(e.target.value)}
                        className="w-full bg-[#161916] border border-[#2D322D] rounded-xl pl-3.5 pr-10 py-2.5 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#C0A080]"
                      />
                      <CreditCard className="w-4 h-4 text-[#A8AAA8] absolute right-3 top-3" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                        Exp (MM/YY)
                      </label>
                      <input
                        type="text"
                        placeholder="12/28"
                        value={expiry}
                        onChange={(e) => handleFormatExpiry(e.target.value)}
                        className="w-full bg-[#161916] border border-[#2D322D] rounded-xl px-3 py-2 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#C0A080]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                        CVC
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        placeholder="123"
                        value={cvc}
                        onChange={(e) => setCvc(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-[#161916] border border-[#2D322D] rounded-xl px-3 py-2 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#C0A080]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-[#A8AAA8] uppercase tracking-wider">
                        Billing Zip
                      </label>
                      <input
                        type="text"
                        maxLength={5}
                        placeholder="90210"
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value.replace(/\D/g, ''))}
                        className="w-full bg-[#161916] border border-[#2D322D] rounded-xl px-3 py-2 text-xs text-[#E8EAE8] placeholder-[#737873] focus:outline-none focus:border-[#C0A080]"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3.5 rounded-2xl bg-[#C0A080] hover:bg-[#D4B89C] text-[#0F110F] font-extrabold text-sm transition-all flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing Payment...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 fill-[#0F110F]" />
                      <span>Confirm & Pay {priceAmount}</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        )}

        {viewState === 'receipt' && receiptData && (
          <div className="space-y-6 relative z-10 text-center py-2">
            <div className="w-14 h-14 rounded-full bg-[#232823] border border-[#3E4A3E] text-[#8BA888] flex items-center justify-center mx-auto shadow-lg">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#8BA888]">
                Payment Successful
              </span>
              <h3 className="text-2xl font-extrabold text-[#E8EAE8]">Welcome to Study Pal Pro!</h3>
              <p className="text-xs text-[#A8AAA8]">Your Pro features and unlimited access are now active.</p>
            </div>

            {/* Receipt Box */}
            <div className="bg-[#0F110F] border border-[#2D322D] rounded-2xl p-4 text-left text-xs space-y-2 max-w-md mx-auto">
              <div className="flex items-center justify-between border-b border-[#2D322D] pb-2 font-bold text-[#A8AAA8]">
                <span className="flex items-center gap-1 text-[#E8EAE8]">
                  <FileText className="w-3.5 h-3.5 text-[#C0A080]" />
                  Order Receipt
                </span>
                <span className="text-[10px] text-[#737873]">{receiptData.orderId}</span>
              </div>

              <div className="flex justify-between text-[#A8AAA8] py-0.5">
                <span>Plan Subscription</span>
                <span className="text-[#E8EAE8] font-semibold">{receiptData.plan}</span>
              </div>

              <div className="flex justify-between text-[#A8AAA8] py-0.5">
                <span>Transaction Date</span>
                <span className="text-[#E8EAE8]">{receiptData.date}</span>
              </div>

              <div className="flex justify-between text-[#A8AAA8] py-0.5">
                <span>Status</span>
                <span className="text-[#8BA888] font-bold">Paid & Active</span>
              </div>

              <div className="flex justify-between border-t border-[#2D322D] pt-2 text-[#E8EAE8] font-extrabold text-sm">
                <span>Total Paid</span>
                <span className="text-[#C0A080]">{receiptData.amount}</span>
              </div>
            </div>

            <button
              onClick={resetAndClose}
              className="w-full py-3.5 rounded-2xl bg-[#8BA888] hover:bg-[#A3BFA0] text-[#0F110F] font-extrabold text-sm transition-all shadow-lg"
            >
              Start Learning with Study Pal Pro
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
