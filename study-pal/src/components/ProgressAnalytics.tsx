import React, { useState } from 'react';
import { UserStats, UserPlan } from '../types';
import {
  Flame,
  Award,
  Trophy,
  Clock,
  Sparkles,
  AlertTriangle,
  TrendingUp,
  BarChart2,
  CheckCircle,
  RefreshCcw,
} from 'lucide-react';

interface Props {
  userStats: UserStats;
  userPlan: UserPlan;
  onOpenUpgradeModal: () => void;
}

export const ProgressAnalytics: React.FC<Props> = ({ userStats, userPlan, onOpenUpgradeModal }) => {
  const [aiInsights, setAiInsights] = useState<
    { title: string; recommendation: string; focusTopic: string; priority: string }[]
  >([
    {
      title: 'Multivariable Calculus Lagrange Recall',
      recommendation:
        'Your recall accuracy on Lagrange Multiplier constraint equations is 42%. Review 3 flashcards today to lock in retention.',
      focusTopic: 'Mathematics',
      priority: 'High',
    },
    {
      title: 'Daily Active Recall Goal',
      recommendation:
        'Complete 10 minutes of flashcard study today to hit your daily learning goal.',
      focusTopic: 'Computer Science',
      priority: 'Medium',
    },
  ]);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);

  const handleRefreshInsights = async () => {
    setIsGeneratingInsights(true);
    try {
      const res = await fetch('/api/generate/analytics-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userStats }),
      });
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        setAiInsights(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#8BA888] uppercase tracking-wider">
              Learning Analytics & Progress Tracking
            </span>
            <h2 className="text-xl font-bold text-[#E8EAE8] mt-1">Study Dashboard</h2>
          </div>
          <button
            onClick={handleRefreshInsights}
            disabled={isGeneratingInsights}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#232823] text-[#8BA888] border border-[#3E4A3E] text-xs font-semibold hover:bg-[#2D382D] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#8BA888] fill-[#8BA888]" />
            <span>{isGeneratingInsights ? 'Analyzing...' : 'Generate AI Report'}</span>
          </button>
        </div>
        <p className="text-xs text-[#A8AAA8]">
          AI tracks your active recall rates, weak concept areas, and recommended revision times.
        </p>
      </div>

      {/* Top 4 KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-2">
          <div className="flex items-center justify-between text-[#8BA888]">
            <Clock className="w-5 h-5 text-[#8BA888]" />
            <span className="text-[10px] font-bold uppercase bg-[#232823] text-[#8BA888] px-2 py-0.5 rounded-full border border-[#3E4A3E]">
              Today
            </span>
          </div>
          <div className="text-2xl font-extrabold text-[#E8EAE8]">{userStats.todayStudyMinutes} mins</div>
          <p className="text-[11px] text-[#A8AAA8]">Studied Today</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-2">
          <div className="flex items-center justify-between text-[#8BA888]">
            <Award className="w-5 h-5 text-[#8BA888]" />
            <span className="text-[10px] font-bold uppercase bg-[#232823] text-[#8BA888] px-2 py-0.5 rounded-full border border-[#3E4A3E]">
              Mastered
            </span>
          </div>
          <div className="text-2xl font-extrabold text-[#E8EAE8]">{userStats.totalCardsMastered}</div>
          <p className="text-[11px] text-[#A8AAA8]">Flashcards Mastered</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-2">
          <div className="flex items-center justify-between text-[#8BA888]">
            <Trophy className="w-5 h-5 text-[#8BA888]" />
            <span className="text-[10px] font-bold uppercase bg-[#232823] text-[#8BA888] px-2 py-0.5 rounded-full border border-[#3E4A3E]">
              Quizzes
            </span>
          </div>
          <div className="text-2xl font-extrabold text-[#E8EAE8]">{userStats.totalQuizzesTaken}</div>
          <p className="text-[11px] text-[#A8AAA8]">Interactive Quizzes Taken</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-2">
          <div className="flex items-center justify-between text-[#C0A080]">
            <Clock className="w-5 h-5 text-[#C0A080]" />
            <span className="text-[10px] font-bold uppercase bg-[#38332D] text-[#C0A080] px-2 py-0.5 rounded-full border border-[#C0A080]/30">
              Total
            </span>
          </div>
          <div className="text-2xl font-extrabold text-[#E8EAE8]">{userStats.totalStudyMinutes} mins</div>
          <p className="text-[11px] text-[#A8AAA8]">Time Spent Studying</p>
        </div>
      </div>

      {/* AI Recommendations List */}
      <div className="p-6 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#8BA888]" />
            <h3 className="text-sm font-bold text-[#E8EAE8]">AI Personalized Study Recommendations</h3>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-3">
          {aiInsights.map((insight, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-[#0F110F] border border-[#2D322D] space-y-2 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#E8EAE8]">{insight.title}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    insight.priority === 'High'
                      ? 'bg-[#38332D] text-[#C0A080] border border-[#C0A080]/30'
                      : 'bg-[#232823] text-[#8BA888] border border-[#3E4A3E]'
                  }`}
                >
                  {insight.priority} Priority
                </span>
              </div>
              <p className="text-[#A8AAA8] leading-relaxed">{insight.recommendation}</p>
              <div className="text-[10px] text-[#8BA888] font-semibold uppercase">
                Topic: {insight.focusTopic}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Subject Mastery Progress Bars & Weak Points */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Category Mastery */}
        <div className="p-6 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-4">
          <h3 className="text-sm font-bold text-[#E8EAE8] flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-[#8BA888]" />
            <span>Mastery by Subject Area</span>
          </h3>

          <div className="space-y-3 text-xs">
            {Object.entries(userStats.categoryMastery || {}).map(([cat, score]) => (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between font-medium">
                  <span className="text-[#E8EAE8]">{cat}</span>
                  <span className="text-[#A8AAA8] font-mono">{score}%</span>
                </div>
                <div className="w-full bg-[#0F110F] rounded-full h-2 overflow-hidden border border-[#2D322D]">
                  <div
                    className="bg-[#8BA888] h-full rounded-full transition-all duration-500"
                    style={{ width: `${score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weak Concepts Identifier */}
        <div className="p-6 rounded-2xl bg-[#161916] border border-[#2D322D] space-y-4">
          <h3 className="text-sm font-bold text-[#E8EAE8] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#C0A080]" />
            <span>Targeted Concept Weak Points</span>
          </h3>

          <div className="space-y-2 text-xs">
            {userStats.weakConcepts.map((item, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-[#0F110F] border border-[#2D322D] flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-[#E8EAE8]">{item.concept}</div>
                  <div className="text-[10px] text-[#A8AAA8]">{item.topic}</div>
                </div>
                <div className="text-right">
                  <span className="font-mono font-bold text-[#C0A080]">{item.recallRate}%</span>
                  <span className="block text-[10px] text-[#737873]">Recall Rate</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
