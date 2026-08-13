import React, { useState } from 'react';
import { Copy, Check, Code, Sigma } from 'lucide-react';

interface Props {
  mathFormula?: string;
  codeSnippet?: string;
  codeLanguage?: string;
  text?: string;
  content?: string;
  className?: string;
}

export const MathCodeRenderer: React.FC<Props> = ({
  mathFormula,
  codeSnippet,
  codeLanguage = 'python',
  text,
  content,
  className = '',
}) => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const rawText = content || text || '';

  const handleCopyCode = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const renderFormattedText = (input: string) => {
    if (!input) return null;

    if (input.includes('```')) {
      const parts = input.split(/(```[\s\S]*?```)/g);
      return parts.map((part, index) => {
        if (part.startsWith('```')) {
          const match = part.match(/^```(\w+)?\n?([\s\S]*?)```$/);
          const lang = match?.[1] || codeLanguage || 'code';
          const code = match?.[2]?.trim() || part.replace(/^```\w*\n?/, '').replace(/```$/, '').trim();

          return (
            <div key={index} className="my-3 rounded-2xl border border-[#2D382D] bg-[#0A0E0A] overflow-hidden text-xs sm:text-sm font-mono shadow-xl">
              <div className="flex items-center justify-between px-4 py-2 bg-[#141A14] border-b border-[#222E22] text-[#A8AAA8]">
                <div className="flex items-center gap-2">
                  <Code className="w-3.5 h-3.5 text-[#38EF7D]" />
                  <span className="capitalize font-bold text-[#E8EAE8] text-xs">{lang}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(code, index)}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1C2C1D] hover:bg-[#253A26] border border-[#38EF7D]/30 text-[#38EF7D] transition-colors text-[11px] font-bold cursor-pointer"
                >
                  {copiedIndex === index ? (
                    <>
                      <Check className="w-3 h-3 text-[#38EF7D]" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 text-[#C0E8C0] overflow-x-auto leading-relaxed custom-scrollbar">
                <code>{code}</code>
              </pre>
            </div>
          );
        }

        return (
          <div key={index} className="whitespace-pre-wrap leading-relaxed text-[#E8EAE8] font-normal text-xs sm:text-sm space-y-1.5">
            {part.split('\n').map((line, lineIdx) => {
              if (line.trim().startsWith('$$') && line.trim().endsWith('$$')) {
                const formula = line.trim().slice(2, -2).trim();
                return (
                  <div key={lineIdx} className="my-2 p-3 rounded-xl bg-[#141E14] border border-[#2B3E2C] text-[#38EF7D] font-mono text-center overflow-x-auto shadow-inner flex items-center justify-center gap-2">
                    <Sigma className="w-4 h-4 text-[#38EF7D] shrink-0" />
                    <span className="text-sm font-bold">{formula}</span>
                  </div>
                );
              }
              return line ? <p key={lineIdx}>{line}</p> : <div key={lineIdx} className="h-1" />;
            })}
          </div>
        );
      });
    }

    return (
      <div className="whitespace-pre-wrap leading-relaxed text-[#E8EAE8] font-normal text-xs sm:text-sm space-y-1.5">
        {input.split('\n').map((line, lineIdx) => {
          if (line.trim().startsWith('$$') && line.trim().endsWith('$$')) {
            const formula = line.trim().slice(2, -2).trim();
            return (
              <div key={lineIdx} className="my-2 p-3 rounded-xl bg-[#141E14] border border-[#2B3E2C] text-[#38EF7D] font-mono text-center overflow-x-auto shadow-inner flex items-center justify-center gap-2">
                <Sigma className="w-4 h-4 text-[#38EF7D] shrink-0" />
                <span className="text-sm font-bold">{formula}</span>
              </div>
            );
          }
          return line ? <p key={lineIdx}>{line}</p> : <div key={lineIdx} className="h-1" />;
        })}
      </div>
    );
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {rawText && renderFormattedText(rawText)}

      {mathFormula && (
        <div className="my-2 p-3.5 rounded-xl bg-[#141E14] border border-[#2B3E2C] text-[#38EF7D] font-mono text-center overflow-x-auto shadow-inner flex items-center justify-center gap-2.5">
          <Sigma className="w-4 h-4 text-[#38EF7D] shrink-0" />
          <span className="text-base font-bold tracking-wide">{mathFormula}</span>
        </div>
      )}

      {codeSnippet && (
        <div className="my-2 rounded-2xl border border-[#2D382D] bg-[#0A0E0A] overflow-hidden text-xs sm:text-sm font-mono shadow-xl">
          <div className="flex items-center justify-between px-4 py-2 bg-[#141A14] border-b border-[#222E22] text-[#A8AAA8]">
            <div className="flex items-center gap-2">
              <Code className="w-3.5 h-3.5 text-[#38EF7D]" />
              <span className="capitalize font-bold text-[#E8EAE8] text-xs">{codeLanguage}</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode(codeSnippet, 999)}
              className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#1C2C1D] hover:bg-[#253A26] text-[#38EF7D] transition-colors text-xs font-bold cursor-pointer"
            >
              {copiedIndex === 999 ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#38EF7D]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 text-[#C0E8C0] overflow-x-auto leading-relaxed custom-scrollbar">
            <code>{codeSnippet}</code>
          </pre>
        </div>
      )}
    </div>
  );
};
