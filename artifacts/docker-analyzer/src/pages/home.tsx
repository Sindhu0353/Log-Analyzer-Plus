import { useState, useRef, useCallback } from "react";
import { analyzeLogs, type LogAnalysis, SAMPLE_LOGS } from "@/lib/analyzer";
import { AnalysisResults } from "@/components/AnalysisResults";
import { SummaryCards } from "@/components/SummaryCards";
import { Terminal, Upload, FileText, Zap, ChevronDown } from "lucide-react";

export default function Home() {
  const [logs, setLogs] = useState("");
  const [analysis, setAnalysis] = useState<LogAnalysis | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const runAnalysis = useCallback((input: string) => {
    const result = analyzeLogs(input);
    setAnalysis(result);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  }, []);

  const handleAnalyze = () => {
    if (!logs.trim()) return;
    runAnalysis(logs);
  };

  const handleSampleLogs = () => {
    setLogs(SAMPLE_LOGS);
    setFileName(null);
    runAnalysis(SAMPLE_LOGS);
  };

  const handleFileRead = (file: File) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setLogs(text);
      runAnalysis(text);
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileRead(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileRead(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleClear = () => {
    setLogs("");
    setAnalysis(null);
    setFileName(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Header */}
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <Terminal className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Docker Failure Analyzer</h1>
            <p className="text-xs text-gray-500">Detect • Classify • Fix Docker errors</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="px-2 py-1 text-xs bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full font-mono">
              v1.0
            </span>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 pt-12 pb-8">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-sm mb-5">
            <Zap className="w-3.5 h-3.5" />
            <span>Pattern-based log intelligence</span>
          </div>
          <h2 className="text-4xl font-bold text-white mb-4 tracking-tight">
            Stop guessing why your<br />
            <span className="text-blue-400">containers are failing</span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Paste your Docker logs and get instant error classification, root cause analysis, and step-by-step fixes — no external API required.
          </p>
        </div>

        {/* Input area */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
          {/* Toolbar */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800 bg-gray-900/50">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-500/70" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
                <div className="w-3 h-3 rounded-full bg-green-500/70" />
              </div>
              <span className="text-xs text-gray-500 font-mono ml-2">
                {fileName ?? "docker_logs.txt"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleSampleLogs}
                className="text-xs text-gray-400 hover:text-blue-400 transition-colors px-2 py-1 rounded hover:bg-blue-500/10"
              >
                Load sample logs
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-gray-400 hover:text-gray-200 transition-colors flex items-center gap-1 px-2 py-1 rounded hover:bg-gray-800"
              >
                <Upload className="w-3 h-3" />
                Upload file
              </button>
              {logs && (
                <button
                  onClick={handleClear}
                  className="text-xs text-gray-600 hover:text-gray-400 transition-colors px-2 py-1 rounded hover:bg-gray-800"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Drop zone / textarea */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            className={`relative transition-colors ${isDragging ? "bg-blue-500/5 border-blue-500/30" : ""}`}
          >
            {!logs && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none opacity-40">
                <FileText className="w-10 h-10 text-gray-600" />
                <span className="text-sm text-gray-500">Paste logs or drag & drop a .txt / .log file here</span>
              </div>
            )}
            <textarea
              value={logs}
              onChange={(e) => setLogs(e.target.value)}
              className="w-full h-72 bg-transparent px-4 py-4 font-mono text-sm text-gray-300 resize-none focus:outline-none leading-relaxed"
              spellCheck={false}
              placeholder=""
            />
          </div>

          {/* Footer bar */}
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-800 bg-gray-900/50">
            <span className="text-xs text-gray-600 font-mono">
              {logs ? `${logs.split("\n").filter(l => l.trim()).length} lines` : "0 lines"}
            </span>
            <button
              onClick={handleAnalyze}
              disabled={!logs.trim()}
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-semibold rounded-lg transition-all duration-200 disabled:cursor-not-allowed shadow-lg shadow-blue-600/20"
            >
              <Zap className="w-4 h-4" />
              Analyze Logs
            </button>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.log,.out"
          className="hidden"
          onChange={handleFileChange}
        />

        {analysis && (
          <div className="flex justify-center mt-4">
            <button
              onClick={() => resultsRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-300 transition-colors"
            >
              <ChevronDown className="w-4 h-4 animate-bounce" />
              View results
            </button>
          </div>
        )}
      </section>

      {/* Results */}
      {analysis && (
        <section ref={resultsRef} className="max-w-6xl mx-auto px-4 pb-16">
          <div className="mb-6">
            <h3 className="text-xl font-bold text-white mb-1">Analysis Results</h3>
            <p className="text-sm text-gray-500">
              Scanned <span className="text-gray-300">{analysis.totalLines}</span> lines —{" "}
              found <span className="text-red-400 font-semibold">{analysis.errorLines}</span> error{analysis.errorLines !== 1 ? "s" : ""}
            </p>
          </div>

          <SummaryCards summary={analysis.summary} />

          {analysis.results.length === 0 ? (
            <div className="mt-8 flex flex-col items-center justify-center py-16 bg-gray-900 border border-gray-800 rounded-2xl text-center">
              <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mb-4">
                <span className="text-2xl">✓</span>
              </div>
              <p className="text-gray-300 font-semibold">No errors detected</p>
              <p className="text-gray-600 text-sm mt-1">Your logs appear clean!</p>
            </div>
          ) : (
            <div className="mt-6">
              <AnalysisResults results={analysis.results} />
            </div>
          )}
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-gray-800 bg-gray-950 py-8">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <p className="text-xs text-gray-700">
            Docker Failure Analyzer — pattern-based, no API calls, all analysis runs locally in your browser.
          </p>
        </div>
      </footer>
    </div>
  );
}
