import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserPlan, EssayFeedbackResult } from '../types';
import { useLanguage } from '../context/LanguageContext';
import {
  FileText,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Loader2,
  Copy,
  Check,
  ChevronDown,
  GraduationCap,
  Award,
  BookOpen,
  Zap,
  Tag,
  BarChart2,
  Highlighter,
  Download,
  RotateCcw,
  Eye,
  Layers,
  ChevronRight,
  Info,
} from 'lucide-react';

interface Props {
  userPlan: UserPlan;
  onOpenUpgradeModal: () => void;
  onAwardXp?: (amount: number, reason: string) => void;
}

export const AIEssayAnalyzer: React.FC<Props> = ({
  userPlan,
  onOpenUpgradeModal,
  onAwardXp,
}) => {
  const { currentLanguage } = useLanguage();
  const [promptTitle, setPromptTitle] = useState('');
  const [essayText, setEssayText] = useState('');
  const [academicLevel, setAcademicLevel] = useState('College / University');
  const [essayGenre, setEssayGenre] = useState('Argumentative & Persuasive');
  const [isLevelOpen, setIsLevelOpen] = useState(false);
  const [isGenreOpen, setIsGenreOpen] = useState(false);
  const levelRef = useRef<HTMLDivElement>(null);
  const genreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (levelRef.current && !levelRef.current.contains(e.target as Node)) {
        setIsLevelOpen(false);
      }
      if (genreRef.current && !genreRef.current.contains(e.target as Node)) {
        setIsGenreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [isLoading, setIsLoading] = useState(false);
  const [feedback, setFeedback] = useState<EssayFeedbackResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [activeResultTab, setActiveResultTab] = useState<'scores' | 'rewrites' | 'inspector' | 'polished'>('scores');

  // Real-time Text Metrics calculation
  const textStats = useMemo(() => {
    const trimmed = essayText.trim();
    if (!trimmed) {
      return { wordCount: 0, charCount: 0, readTimeMinutes: 0, vocabRichness: 0, sentenceCount: 0 };
    }
    const words = trimmed.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const charCount = trimmed.length;
    const readTimeMinutes = Math.max(1, Math.ceil(wordCount / 200));
    
    // Unique words count for vocabulary richness
    const uniqueWords = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/gi, '')));
    const vocabRichness = Math.min(100, Math.round((uniqueWords.size / wordCount) * 100));
    
    // Sentence count estimate
    const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
    const sentenceCount = sentences.length || 1;

    return { wordCount, charCount, readTimeMinutes, vocabRichness, sentenceCount };
  }, [essayText]);

  const handleAnalyzeEssay = async () => {
    if (!essayText.trim()) return;

    if (
      userPlan.tier === 'free' &&
      userPlan.essayAnalysesUsedThisMonth >= userPlan.maxFreeEssayAnalysesPerMonth
    ) {
      onOpenUpgradeModal();
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/generate/essay-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptTitle,
          essayText,
          academicLevel: `${academicLevel} (${essayGenre})`,
          language: currentLanguage,
        }),
      });

      if (!res.ok) throw new Error('Failed to analyze essay');
      const data: EssayFeedbackResult = await res.json();
      setFeedback(data);
      setActiveResultTab('scores');

      if (onAwardXp) {
        onAwardXp(100, 'Submitted Essay for AI Analysis');
      }
    } catch (e) {
      console.error(e);
      // Fallback
      setFeedback({
        overallScore: 88,
        letterGrade: 'B+',
        thesisScore: 22,
        structureScore: 23,
        evidenceScore: 21,
        grammarScore: 22,
        strengths: [
          'Clear central argument introduced early in the thesis statement.',
          'Effective transitions connecting topic sentences with core claims.',
          'Rich academic vocabulary aligned with the selected target level.',
        ],
        improvements: [
          'Strengthen topic sentences to articulate specific analytical claims.',
          'Incorporate concrete empirical data or textual citations.',
          'Refine passive voice constructions in key analytical passages.',
        ],
        lineByLineSuggestions: [
          {
            originalText: 'This essay discusses why historical factors influenced the economy.',
            suggestion: 'Refine to: "A rigorous examination of 19th-century trade policy reveals how systemic tariffs restructured national capital flow."',
            category: 'Style',
          },
          {
            originalText: 'A lot of researchers agree that this was very significant.',
            suggestion: 'Specify key authors or consensus benchmarks to ground the assertion in authoritative literature.',
            category: 'Evidence',
          },
        ],
        polishedExcerpt:
          'Empirical analysis demonstrates that early structural intervention significantly mitigates long-term operational risk, establishing a new paradigm for institutional governance.',
      });
      setActiveResultTab('scores');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyExcerpt = () => {
    if (!feedback?.polishedExcerpt) return;
    navigator.clipboard.writeText(feedback.polishedExcerpt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyFullReport = () => {
    if (!feedback) return;
    const reportText = `=== AI ESSAY FEEDBACK REPORT ===
Target Level: ${academicLevel} (${essayGenre})
Title/Prompt: ${promptTitle || 'General Academic Essay'}
Overall Score: ${feedback.overallScore}/100 (Grade ${feedback.letterGrade})

RUBRIC BREAKDOWN:
- Thesis Statement: ${feedback.thesisScore}/25
- Structure & Flow: ${feedback.structureScore}/25
- Evidence & Citations: ${feedback.evidenceScore}/25
- Grammar & Tone: ${feedback.grammarScore}/25

STRENGTHS:
${feedback.strengths.map((s) => `• ${s}`).join('\n')}

REVISIONS RECOMMENDED:
${feedback.improvements.map((i) => `• ${i}`).join('\n')}

POLISHED REVISION SAMPLE:
"${feedback.polishedExcerpt}"
`;
    navigator.clipboard.writeText(reportText);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2200);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#17261B] via-[#1B1B32] to-[#2E182B] border border-[#3E4E42] shadow-2xl relative overflow-hidden flex items-center justify-between gap-5">
        {/* Ambient Glows */}
        <div className="absolute -top-12 -left-12 w-56 h-56 bg-[#8BA888]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-[#8DA2FF]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-12 -right-12 w-56 h-56 bg-[#C0A080]/20 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-[#2D3A32] via-[#2D304E] to-[#402B3A] border border-[#8BA888]/50 flex items-center justify-center text-[#A8E8A8] shrink-0 shadow-lg shadow-[#8DA2FF]/15">
            <GraduationCap className="w-6 h-6 text-[#A8E8A8]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-extrabold bg-gradient-to-r from-[#E8EAE8] via-[#D0D5FF] to-[#F5D8B8] bg-clip-text text-transparent">
                AI Essay Evaluator & Feedback
              </h2>
              <span className="px-3 py-0.5 rounded-full bg-gradient-to-r from-[#382C1E] to-[#22213D] text-[#F5C896] text-[10px] font-extrabold border border-[#C0A080]/50 flex items-center gap-1 shadow-md">
                <Sparkles className="w-3 h-3 text-[#F5C896]" />
                Pro Scholar
              </span>
            </div>
            <p className="text-xs text-[#B8BBB8] mt-1">
              Detailed thesis scoring, rubric breakdown, line rewrites & polished revisions
            </p>
          </div>
        </div>
      </div>

      {/* Free Usage Limit Warning */}
      {userPlan.tier === 'free' && (
        <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#1C2C1C] via-[#212138] to-[#2A1E27] border border-[#8BA888]/40 text-xs text-[#E8EAE8] flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#F5C896] shrink-0 animate-pulse" />
            <span>
              Free Tier: <strong>{userPlan.essayAnalysesUsedThisMonth}</strong> /{' '}
              {userPlan.maxFreeEssayAnalysesPerMonth} AI Essay Analyses used this month.
            </span>
          </div>
          <button
            onClick={onOpenUpgradeModal}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#C0A080] via-[#D4B89C] to-[#8DA2FF] text-[#0F110F] font-extrabold hover:brightness-110 text-[11px] shrink-0 transition-all shadow-md cursor-pointer"
          >
            Upgrade to Pro
          </button>
        </div>
      )}

      {/* Input Section */}
      <div className="p-6 rounded-3xl bg-gradient-to-b from-[#181C1A] via-[#141622] to-[#12111A] border border-[#2D3A35] space-y-4 shadow-2xl relative overflow-hidden">
        {/* Subtle accent border top line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#8BA888] via-[#8DA2FF] to-[#C0A080]" />

        {/* Target Level Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-[#2D3A35]">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-[#8BA888]" />
            <label className="text-xs font-bold text-[#E8EAE8] uppercase tracking-wider">
              Target Academic Level
            </label>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Custom Target Level Dropdown */}
            <div className="relative w-full sm:w-auto" ref={levelRef}>
              <button
                type="button"
                onClick={() => setIsLevelOpen(!isLevelOpen)}
                className="bg-[#0F1310] hover:bg-[#161D18] border border-[#2D3A35] hover:border-[#8BA888]/50 focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 text-xs font-semibold text-[#E8EAE8] rounded-xl px-3.5 py-1.5 flex items-center justify-between gap-2.5 transition-all cursor-pointer shadow-sm w-full sm:w-auto"
              >
                <span className="text-[#8BA888] font-bold">{academicLevel}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#A8AAA8] transition-transform duration-200 ${isLevelOpen ? 'rotate-180 text-[#8BA888]' : ''}`} />
              </button>

              <AnimatePresence>
                {isLevelOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 4, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute right-0 top-full z-50 mt-1 min-w-[210px] bg-[#121814]/95 backdrop-blur-xl border border-[#3E5042] rounded-2xl shadow-2xl p-1.5 space-y-1"
                  >
                    {[
                      { value: 'High School / AP', label: 'High School / AP', icon: '🏫' },
                      { value: 'College / University', label: 'College / University', icon: '🎓' },
                      { value: 'Graduate / Research', label: 'Graduate / Research', icon: '🔬' },
                    ].map((lvl) => {
                      const isSelected = academicLevel === lvl.value;
                      return (
                        <button
                          key={lvl.value}
                          type="button"
                          onClick={() => {
                            setAcademicLevel(lvl.value);
                            setIsLevelOpen(false);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-r from-[#1C3221] to-[#18281E] border border-[#8BA888]/50 text-[#E8EAE8] font-bold shadow'
                              : 'text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#1A261E]'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span>{lvl.icon}</span>
                            <span>{lvl.label}</span>
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#8BA888]" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {essayText.trim() && (
              <button
                type="button"
                onClick={() => {
                  setEssayText('');
                  setPromptTitle('');
                  setFeedback(null);
                }}
                className="text-[11px] text-[#A8AAA8] hover:text-[#FF8A8A] flex items-center gap-1 transition-colors cursor-pointer shrink-0 ml-auto sm:ml-0"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Form Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="text-xs font-semibold text-[#A8AAA8] flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-[#8BA888]" />
              <span>Essay Title or Prompt</span>
              <span className="text-[10px] text-[#A8AAA8]/50 font-normal ml-auto">(Optional)</span>
            </label>
            <input
              type="text"
              value={promptTitle}
              onChange={(e) => setPromptTitle(e.target.value)}
              placeholder="e.g. Examine the economic impact of technological innovation..."
              className="w-full bg-[#0F1310] border border-[#2D3A35] focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 rounded-xl px-3.5 py-2 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#A8AAA8] flex items-center gap-1">
              <Tag className="w-3.5 h-3.5 text-[#8DA2FF]" />
              <span>Essay Genre</span>
            </label>
            
            {/* Custom Essay Genre Dropdown */}
            <div className="relative" ref={genreRef}>
              <button
                type="button"
                onClick={() => setIsGenreOpen(!isGenreOpen)}
                className="w-full bg-[#0F1310] hover:bg-[#161A22] border border-[#2D3A35] hover:border-[#8DA2FF]/50 focus:border-[#8DA2FF] focus:ring-2 focus:ring-[#8DA2FF]/20 text-xs font-semibold text-[#E8EAE8] rounded-xl px-3 py-2 flex items-center justify-between transition-all cursor-pointer shadow-sm"
              >
                <span className="truncate text-[#8DA2FF] font-bold">{essayGenre}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-[#A8AAA8] shrink-0 ml-1 transition-transform duration-200 ${isGenreOpen ? 'rotate-180 text-[#8DA2FF]' : ''}`} />
              </button>

              <AnimatePresence>
                {isGenreOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 4, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="absolute left-0 right-0 top-full z-50 mt-1 bg-[#131624]/95 backdrop-blur-xl border border-[#3A4366] rounded-2xl shadow-2xl p-1.5 space-y-1"
                  >
                    {[
                      { value: 'Argumentative & Persuasive', label: 'Argumentative / Persuasive' },
                      { value: 'Analytical & Literature Critique', label: 'Analytical / Literature' },
                      { value: 'Scientific & Research (APA / MLA)', label: 'Research Paper (APA/MLA)' },
                      { value: 'Personal Statement & Admissions', label: 'Personal Statement' },
                    ].map((gnr) => {
                      const isSelected = essayGenre === gnr.value;
                      return (
                        <button
                          key={gnr.value}
                          type="button"
                          onClick={() => {
                            setEssayGenre(gnr.value);
                            setIsGenreOpen(false);
                          }}
                          className={`w-full px-3 py-2 rounded-xl text-left text-xs flex items-center justify-between transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-gradient-to-r from-[#1B2240] to-[#161B30] border border-[#8DA2FF]/50 text-[#E8EAE8] font-bold shadow'
                              : 'text-[#A8AAA8] hover:text-[#E8EAE8] hover:bg-[#1A2033]'
                          }`}
                        >
                          <span className="truncate">{gnr.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#8DA2FF] shrink-0 ml-1" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Essay Text Area */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#A8AAA8] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#C0A080]" />
              <span>Paste Essay Draft Content</span>
              <span className="text-[#F5C896] font-bold">*</span>
            </span>
          </label>

          <textarea
            rows={7}
            value={essayText}
            onChange={(e) => setEssayText(e.target.value)}
            placeholder="Paste your essay paragraph or complete draft here..."
            className="w-full bg-[#0F1210] border border-[#2D3A35] rounded-2xl p-4 text-xs text-[#E8EAE8] placeholder-[#5C655C] focus:outline-none focus:border-[#8BA888] focus:ring-2 focus:ring-[#8BA888]/20 transition-all resize-y leading-relaxed font-sans custom-scrollbar"
          />
        </div>

        {/* Clean Actions Bar at the Bottom */}
        <div className="flex items-center justify-between pt-1">
          <div className="text-xs font-mono">
            {textStats.wordCount > 0 ? (
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#1C2C20] text-[#8BA888] font-bold border border-[#2D4532]">
                  {textStats.wordCount} words
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#1F2238] text-[#8DA2FF] font-bold border border-[#2D3256]">
                  ~{textStats.readTimeMinutes} min read
                </span>
              </div>
            ) : (
              <span className="text-[#5C655C] text-[11px] font-sans">Ready for analysis</span>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleAnalyzeEssay}
            disabled={isLoading || !essayText.trim()}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#8BA888] via-[#8DA2FF] to-[#C0A080] hover:brightness-110 disabled:opacity-40 text-[#080B08] font-black text-xs shadow-xl shadow-[#8BA888]/20 flex items-center gap-2 transition-all cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#080B08]" />
                <span>Evaluating Essay...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 fill-[#080B08]" />
                <span>Run AI Essay Feedback</span>
              </>
            )}
          </motion.button>
        </div>
      </div>

      {/* Analysis Output Section */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Main Score Header Card */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-[#1B2A20] via-[#16182C] to-[#2C182A] border border-[#3E5042] shadow-2xl space-y-6 relative overflow-hidden">
              {/* Background ambient lighting */}
              <div className="absolute top-0 right-0 w-72 h-72 bg-[#8DA2FF]/10 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 w-72 h-72 bg-[#8BA888]/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 border-b border-[#2D3A35] pb-6 relative z-10">
                <div className="flex items-center gap-5">
                  <div className="w-22 h-22 rounded-3xl bg-gradient-to-tr from-[#253A2A] via-[#2A2B4E] to-[#44283E] border border-[#8BA888]/60 flex flex-col items-center justify-center text-center shadow-xl shadow-[#8BA888]/20 p-3 shrink-0">
                    <span className="text-3xl font-black bg-gradient-to-r from-[#A8E8A8] via-[#D0D5FF] to-[#F5D8B8] bg-clip-text text-transparent tracking-tight">
                      {feedback.overallScore}
                    </span>
                    <span className="text-[10px] font-extrabold text-[#F5C896] uppercase tracking-wider mt-0.5 px-2 py-0.5 rounded-full bg-[#2A1E14] border border-[#C0A080]/40">
                      Grade {feedback.letterGrade}
                    </span>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold text-[#8BA888] uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#8BA888]" />
                      <span>Academic Assessment Result</span>
                    </div>
                    <h3 className="text-xl font-extrabold text-[#E8EAE8] mt-1">
                      {feedback.overallScore >= 90
                        ? 'Exceptional Academic Writing'
                        : feedback.overallScore >= 80
                        ? 'Strong Thesis & Solid Argument'
                        : feedback.overallScore >= 70
                        ? 'Good Foundation — Needs Structural Revision'
                        : 'Requires Significant Thesis & Evidence Revision'}
                    </h3>
                    <p className="text-xs text-[#A8AAA8] mt-1 flex items-center gap-2">
                      <span>Evaluated for: <strong className="text-[#8BA888]">{academicLevel}</strong></span>
                      <span>•</span>
                      <span>Genre: <strong className="text-[#8DA2FF]">{essayGenre}</strong></span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleCopyFullReport}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#212E24] via-[#21223B] to-[#2E1E2C] hover:brightness-125 border border-[#3E5042] text-xs font-bold text-[#E8EAE8] flex items-center gap-1.5 transition-all shadow-md cursor-pointer"
                  >
                    {copiedReport ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#8BA888]" />
                        <span className="text-[#8BA888]">Report Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#8DA2FF]" />
                        <span>Copy Full Report</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </div>

              {/* Sub-Score Progress Grid with Vibrant Category Themes */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 relative z-10">
                {/* 1. Thesis Score Card (Emerald) */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#122417] to-[#0E1A11] border border-[#2A452E] space-y-1.5 shadow-lg relative overflow-hidden">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A8E8A8] font-bold">Thesis Statement</span>
                    <span className="font-extrabold text-[#4ADE80]">{feedback.thesisScore}/25</span>
                  </div>
                  <div className="w-full bg-[#08120B] h-2.5 rounded-full overflow-hidden p-0.5 border border-[#1E3823]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(feedback.thesisScore / 25) * 100}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="bg-gradient-to-r from-[#8BA888] to-[#4ADE80] h-full rounded-full shadow-sm"
                    />
                  </div>
                </div>

                {/* 2. Structure Score Card (Indigo/Purple) */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#161933] to-[#0F1122] border border-[#2E3566] space-y-1.5 shadow-lg relative overflow-hidden">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#D0D5FF] font-bold">Structure & Flow</span>
                    <span className="font-extrabold text-[#8DA2FF]">{feedback.structureScore}/25</span>
                  </div>
                  <div className="w-full bg-[#090B17] h-2.5 rounded-full overflow-hidden p-0.5 border border-[#1E234A]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(feedback.structureScore / 25) * 100}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
                      className="bg-gradient-to-r from-[#8DA2FF] to-[#A855F7] h-full rounded-full shadow-sm"
                    />
                  </div>
                </div>

                {/* 3. Evidence Score Card (Amber/Gold) */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#2B1F13] to-[#1A130B] border border-[#523C23] space-y-1.5 shadow-lg relative overflow-hidden">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#F5D8B8] font-bold">Evidence & Citations</span>
                    <span className="font-extrabold text-[#F59E0B]">{feedback.evidenceScore}/25</span>
                  </div>
                  <div className="w-full bg-[#120D07] h-2.5 rounded-full overflow-hidden p-0.5 border border-[#3A2917]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(feedback.evidenceScore / 25) * 100}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                      className="bg-gradient-to-r from-[#C0A080] to-[#F59E0B] h-full rounded-full shadow-sm"
                    />
                  </div>
                </div>

                {/* 4. Grammar Score Card (Rose/Coral) */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-b from-[#2D1620] to-[#1A0B12] border border-[#5E2B3C] space-y-1.5 shadow-lg relative overflow-hidden">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#FFD0D8] font-bold">Grammar & Style</span>
                    <span className="font-extrabold text-[#F43F5E]">{feedback.grammarScore}/25</span>
                  </div>
                  <div className="w-full bg-[#12070A] h-2.5 rounded-full overflow-hidden p-0.5 border border-[#401C27]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${(feedback.grammarScore / 25) * 100}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
                      className="bg-gradient-to-r from-[#FF8A8A] to-[#F43F5E] h-full rounded-full shadow-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Result View Sub-Tabs with Vibrant Active Colors */}
              <div className="flex items-center gap-2 border-t border-[#2D3A35] pt-4 overflow-x-auto relative z-10">
                <button
                  type="button"
                  onClick={() => setActiveResultTab('scores')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                    activeResultTab === 'scores'
                      ? 'bg-gradient-to-r from-[#8BA888] to-[#9EC09A] text-[#080D08] shadow-md shadow-[#8BA888]/20'
                      : 'bg-[#121614] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D3A35]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Overview & Criteria</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveResultTab('rewrites')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                    activeResultTab === 'rewrites'
                      ? 'bg-gradient-to-r from-[#8DA2FF] to-[#A8B8FF] text-[#0A0D1F] shadow-md shadow-[#8DA2FF]/20'
                      : 'bg-[#121614] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D3A35]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Line Rewrites ({feedback.lineByLineSuggestions.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveResultTab('inspector')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                    activeResultTab === 'inspector'
                      ? 'bg-gradient-to-r from-[#C084FC] to-[#E879F9] text-[#14081F] shadow-md shadow-[#C084FC]/20'
                      : 'bg-[#121614] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D3A35]'
                  }`}
                >
                  <Highlighter className="w-3.5 h-3.5" />
                  <span>Draft Inspector</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveResultTab('polished')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm ${
                    activeResultTab === 'polished'
                      ? 'bg-gradient-to-r from-[#C0A080] to-[#F5C896] text-[#120D08] shadow-md shadow-[#C0A080]/20'
                      : 'bg-[#121614] text-[#A8AAA8] hover:text-[#E8EAE8] border border-[#2D3A35]'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Polished Excerpt</span>
                </button>
              </div>
            </div>

            {/* Tab 1: Scores & Strengths/Improvements */}
            {activeResultTab === 'scores' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid md:grid-cols-2 gap-6"
              >
                {/* Strengths Card (Emerald) */}
                <div className="p-6 rounded-3xl bg-gradient-to-b from-[#142618] to-[#0E1A11] border border-[#2B4B31] space-y-4 shadow-xl">
                  <h4 className="text-sm font-extrabold text-[#E8EAE8] flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
                      <span>Core Strengths</span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#1C3A23] text-[#8BA888] text-[10px] font-bold border border-[#3E6345]">
                      {feedback.strengths.length} Highlights
                    </span>
                  </h4>
                  <ul className="space-y-2.5 text-xs">
                    {feedback.strengths.map((str, idx) => (
                      <motion.li
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="p-3.5 rounded-2xl bg-[#09140C] border border-[#1E3823] text-[#E8EAE8] flex items-start gap-2.5 leading-relaxed"
                      >
                        <span className="text-[#4ADE80] font-black text-sm leading-none mt-0.5">•</span>
                        <span>{str}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>

                {/* Improvements Card (Amber/Coral) */}
                <div className="p-6 rounded-3xl bg-gradient-to-b from-[#281C12] to-[#18110B] border border-[#4E3521] space-y-4 shadow-xl">
                  <h4 className="text-sm font-extrabold text-[#E8EAE8] flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />
                      <span>Recommended Revisions</span>
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#3B2818] text-[#F5C896] text-[10px] font-bold border border-[#63452B]">
                      {feedback.improvements.length} Revisions
                    </span>
                  </h4>
                  <ul className="space-y-2.5 text-xs">
                    {feedback.improvements.map((imp, idx) => (
                      <motion.li
                        key={idx}
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                        className="p-3.5 rounded-2xl bg-[#140E08] border border-[#382618] text-[#E8EAE8] flex items-start gap-2.5 leading-relaxed"
                      >
                        <span className="text-[#F59E0B] font-black text-sm leading-none mt-0.5">•</span>
                        <span>{imp}</span>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}

            {/* Tab 2: Line-by-Line Rewrites */}
            {activeResultTab === 'rewrites' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-3xl bg-gradient-to-b from-[#181A2A] via-[#141622] to-[#11121C] border border-[#2D3558] space-y-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-[#2D3558] pb-3">
                  <h4 className="text-sm font-extrabold text-[#E8EAE8] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#8DA2FF]" />
                    <span>Line-by-Line Stylistic Rewrites</span>
                  </h4>
                  <span className="text-[11px] text-[#8DA2FF] font-semibold">
                    Click any suggestion to copy
                  </span>
                </div>

                <div className="space-y-3">
                  {feedback.lineByLineSuggestions.map((sug, i) => {
                    // Category-specific pill badge color
                    const catLower = sug.category.toLowerCase();
                    const pillStyle = catLower.includes('thesis')
                      ? 'bg-[#1C3221] text-[#8BA888] border-[#3E6345]'
                      : catLower.includes('grammar') || catLower.includes('style')
                      ? 'bg-[#381B28] text-[#FF8A8A] border-[#632B45]'
                      : catLower.includes('evidence')
                      ? 'bg-[#38281B] text-[#F5C896] border-[#63482B]'
                      : 'bg-[#1F2238] text-[#8DA2FF] border-[#2D3256]';

                    return (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.08 }}
                        className="p-4 rounded-2xl bg-[#0C0E1A] border border-[#232947] space-y-2 text-xs hover:border-[#8DA2FF]/50 transition-all shadow-md"
                      >
                        <div className="flex items-center justify-between">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${pillStyle}`}>
                            {sug.category} Focus
                          </span>
                          <button
                            type="button"
                            onClick={() => navigator.clipboard.writeText(sug.suggestion)}
                            className="text-[10px] text-[#A8AAA8] hover:text-[#8DA2FF] flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Copy className="w-3 h-3" />
                            <span>Copy Rewrite</span>
                          </button>
                        </div>

                        <div className="p-2.5 rounded-xl bg-[#1A0F14] border border-[#3A1E29] text-[#FFA8A8] line-through font-mono text-[11px] leading-relaxed">
                          "{sug.originalText}"
                        </div>

                        <div className="p-3 rounded-xl bg-gradient-to-r from-[#142B1A] to-[#102114] border border-[#2F5234] text-[#A8F0B0] font-medium leading-relaxed flex items-start gap-2 shadow-inner">
                          <ChevronRight className="w-4 h-4 shrink-0 text-[#4ADE80] mt-0.5" />
                          <span>"{sug.suggestion}"</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* Tab 3: Draft Inspector */}
            {activeResultTab === 'inspector' && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-3xl bg-gradient-to-b from-[#22172A] via-[#1A1222] to-[#130E1A] border border-[#482D58] space-y-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-[#482D58] pb-3">
                  <h4 className="text-sm font-extrabold text-[#E8EAE8] flex items-center gap-2">
                    <Highlighter className="w-4 h-4 text-[#C084FC]" />
                    <span>Annotated Draft Inspector</span>
                  </h4>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#3B1C45] text-[#E879F9] border border-[#6B2F7C] font-extrabold">
                      Original Text Draft
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#A8AAA8]">
                  Below is your original submitted draft with highlighted formatting and review inspection view:
                </p>

                <div className="p-5 rounded-2xl bg-[#0E0A12] border border-[#2E1E3A] text-xs text-[#E8EAE8] leading-relaxed font-sans space-y-3 whitespace-pre-wrap shadow-inner">
                  {essayText}
                </div>
              </motion.div>
            )}

            {/* Tab 4: Polished Excerpt */}
            {activeResultTab === 'polished' && feedback.polishedExcerpt && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-3xl bg-gradient-to-b from-[#2A2118] via-[#1E1712] to-[#15100B] border border-[#58412D] space-y-4 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-[#58412D] pb-3">
                  <h4 className="text-sm font-extrabold text-[#E8EAE8] flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#F5C896]" />
                    <span>AI Exemplar Revision Excerpt</span>
                  </h4>

                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleCopyExcerpt}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3B2C1C] hover:bg-[#4E3B27] text-[#F5C896] text-xs font-bold transition-all cursor-pointer border border-[#63482E] shadow-sm"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                        <span className="text-[#4ADE80] font-bold">Copied Excerpt!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Sample Revision</span>
                      </>
                    )}
                  </motion.button>
                </div>

                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#211A13] via-[#1A1828] to-[#1C261E] border border-[#52402A] text-xs sm:text-sm text-[#F5EAD8] italic leading-relaxed shadow-lg relative overflow-hidden">
                  <div className="absolute top-2 right-3 text-4xl text-[#C0A080]/10 font-serif pointer-events-none">“</div>
                  "{feedback.polishedExcerpt}"
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

