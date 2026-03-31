import { useState } from "react";
import { type AnalysisResult, type ErrorCategory } from "@/lib/analyzer";
import { ChevronDown, ChevronRight, AlertTriangle, Wifi, Settings, Clock, HelpCircle, Copy, Check } from "lucide-react";

interface AnalysisResultsProps {
  results: AnalysisResult[];
}

const categoryConfig: Record<ErrorCategory, {
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  badge: string;
}> = {
  "Network Error": {
    icon: Wifi,
    color: "text-red-400",
    bg: "bg-red-500/5",
    border: "border-red-500/20",
    badge: "bg-red-500/10 text-red-400 border border-red-500/20",
  },
  "Configuration Error": {
    icon: Settings,
    color: "text-orange-400",
    bg: "bg-orange-500/5",
    border: "border-orange-500/20",
    badge: "bg-orange-500/10 text-orange-400 border border-orange-500/20",
  },
  "Dependency Readiness Issue": {
    icon: Clock,
    color: "text-yellow-400",
    bg: "bg-yellow-500/5",
    border: "border-yellow-500/20",
    badge: "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20",
  },
  "Unknown": {
    icon: HelpCircle,
    color: "text-gray-400",
    bg: "bg-gray-500/5",
    border: "border-gray-500/20",
    badge: "bg-gray-500/10 text-gray-400 border border-gray-500/20",
  },
};

function ConfidenceBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.round(value * 100)}%` }}
        />
      </div>
      <span className="text-xs font-mono text-gray-500 w-10 text-right">
        {Math.round(value * 100)}%
      </span>
    </div>
  );
}

function CodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <div className="relative mt-2 rounded-lg bg-gray-950 border border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-gray-800">
        <span className="text-xs text-gray-600 font-mono">shell</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-xs text-gray-600 hover:text-gray-300 transition-colors"
        >
          {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <pre className="px-3 py-3 text-xs font-mono text-green-400 overflow-x-auto leading-relaxed">
        {code}
      </pre>
    </div>
  );
}

function ResultCard({ result, index }: { result: AnalysisResult; index: number }) {
  const [expanded, setExpanded] = useState(index === 0);
  const config = categoryConfig[result.primaryCategory];
  const Icon = config.icon;

  return (
    <div className={`border ${config.border} rounded-xl overflow-hidden ${config.bg} transition-all duration-200`}>
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className={`mt-0.5 p-1.5 rounded-lg bg-gray-900 border ${config.border}`}>
          <Icon className={`w-4 h-4 ${config.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${config.badge}`}>
              {result.primaryCategory}
            </span>
            <span className="text-xs text-gray-600">
              {Math.round((result.topCategories[0]?.confidence ?? 0) * 100)}% confidence
            </span>
          </div>
          <p className="text-sm font-mono text-gray-300 mt-1.5 break-all leading-relaxed line-clamp-2">
            {result.originalLine}
          </p>
          {result.topCategories[0]?.matchedKeywords.length > 0 && (
            <div className="flex gap-1 flex-wrap mt-2">
              {result.topCategories[0].matchedKeywords.slice(0, 3).map((kw) => (
                <span key={kw} className="text-xs px-1.5 py-0.5 bg-gray-800 text-gray-500 rounded font-mono">
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="ml-2 mt-0.5 text-gray-600">
          {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="border-t border-gray-800/60 bg-gray-950/40">
          <div className="grid md:grid-cols-3 gap-0 md:divide-x divide-gray-800/60">
            {/* Category breakdown */}
            <div className="p-4">
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <AlertTriangle className="w-3 h-3" />
                Category Confidence
              </h4>
              <div className="space-y-3">
                {result.topCategories.map((cat) => {
                  const c = categoryConfig[cat.category];
                  const barColors: Record<ErrorCategory, string> = {
                    "Network Error": "bg-red-500",
                    "Configuration Error": "bg-orange-500",
                    "Dependency Readiness Issue": "bg-yellow-500",
                    "Unknown": "bg-gray-500",
                  };
                  return (
                    <div key={cat.category}>
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs ${c.color}`}>{cat.category}</span>
                      </div>
                      <ConfidenceBar value={cat.confidence} color={barColors[cat.category]} />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Causes */}
            <div className="p-4">
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                Possible Causes
              </h4>
              <ol className="space-y-3">
                {result.causes.map((cause, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="flex-shrink-0 w-5 h-5 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-xs text-gray-500 font-mono">
                      {i + 1}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-gray-300">{cause.title}</p>
                      <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{cause.description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Fixes */}
            <div className="p-4">
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                Step-by-Step Fix
              </h4>
              <ol className="space-y-4">
                {result.fixes.map((fix) => (
                  <li key={fix.step}>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${config.badge} font-mono`}>
                        {fix.step}
                      </span>
                      <p className="text-xs font-semibold text-gray-200">{fix.title}</p>
                    </div>
                    <p className="text-xs text-gray-500 leading-relaxed ml-6">{fix.description}</p>
                    {fix.code && <div className="ml-6"><CodeBlock code={fix.code} /></div>}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AnalysisResults({ results }: AnalysisResultsProps) {
  return (
    <div className="space-y-3">
      {results.map((result, i) => (
        <ResultCard key={i} result={result} index={i} />
      ))}
    </div>
  );
}
