import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import markdownit from 'markdown-it';
import hljs from 'highlight.js';
import {
  Sun,
  Moon,
  Sparkles,
  Square,
  Upload,
  Copy,
  Check,
  Download,
  Clock,
  Layers,
  AlertTriangle,
  ShieldCheck,
  GitCompare,
  FileText,
  Send,
  Trash2,
  Code2,
} from 'lucide-react';
import DiffViewer from './components/DiffViewer';
import HistoryDrawer from './components/HistoryDrawer';
import ArchitectureModal from './components/ArchitectureModal';
import { analyzeCodeLocally, extractPrimaryCodeBlock } from './utils/staticAnalyzer';
import { SAMPLE_SNIPPETS, TASK_OPTIONS, TARGET_LANGUAGES } from './utils/samples';
import './index.css';

const HISTORY_STORAGE_KEY = 'ai_code_refiner_history_v1';

const md = markdownit({
  html: false,
  breaks: true,
  linkify: true,
});

// Custom fence renderer with highlight.js + Copy button header
md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx];
  const info = (token.info || '').trim().split(/\s+/)[0];
  const rawCode = token.content;

  let highlighted = '';
  let detectedLang = info || 'code';

  if (info && hljs.getLanguage(info)) {
    try {
      highlighted = hljs.highlight(rawCode, { language: info, ignoreIllegals: true }).value;
    } catch {
      highlighted = md.utils.escapeHtml(rawCode);
    }
  } else {
    try {
      const auto = hljs.highlightAuto(rawCode);
      highlighted = auto.value;
      if (!info && auto.language) detectedLang = auto.language;
    } catch {
      highlighted = md.utils.escapeHtml(rawCode);
    }
  }

  const encoded = encodeURIComponent(rawCode);
  return (
    `<div class="code-block-wrapper">` +
    `<div class="code-block-header">` +
    `<span class="code-block-lang">${md.utils.escapeHtml(detectedLang)}</span>` +
    `<button type="button" class="copy-code-btn" data-code="${encoded}">Copy</button>` +
    `</div>` +
    `<pre><code class="hljs">${highlighted}</code></pre>` +
    `</div>`
  );
};

async function readSSEStream(response, onChunk, onDone) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line.startsWith('data: ')) continue;
      const payload = line.slice(6);
      if (payload === '[DONE]') {
        onDone();
        return;
      }
      try {
        const parsed = JSON.parse(payload);
        onChunk(parsed);
      } catch {
        // Ignore partial frames
      }
    }
  }
  onDone();
}

function App() {
  const [code, setCode] = useState('');
  const [task, setTask] = useState('explain');
  const [targetLanguage, setTargetLanguage] = useState('Python');
  const [output, setOutput] = useState('');
  const [outputTab, setOutputTab] = useState('analysis'); // 'analysis' | 'diff'
  const [isGenerating, setIsGenerating] = useState(false);
  const [leftWidth, setLeftWidth] = useState(50);

  // Telemetry state
  const [metrics, setMetrics] = useState({ ttftMs: null, elapsedMs: null, wordCount: 0, guardrailBlocked: false });
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [showWarnings, setShowWarnings] = useState(false);

  // Follow-up state
  const [followupInput, setFollowupInput] = useState('');

  // Drawers & Modals
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isArchOpen, setIsArchOpen] = useState(false);
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return (
        localStorage.getItem('theme') ||
        (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      );
    }
    return 'light';
  });

  const outputRef = useRef(null);
  const textareaRef = useRef(null);
  const gutterRef = useRef(null);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const isDragging = useRef(false);

  // Client-side static pre-analysis (O(n), zero tokens)
  const staticStats = useMemo(() => analyzeCodeLocally(code), [code]);
  const proposedCode = useMemo(() => extractPrimaryCodeBlock(output), [output]);
  const lineCount = useMemo(() => Math.max(1, code.split('\n').length), [code]);
  const renderedHtml = useMemo(() => (output ? md.render(output) : ''), [output]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const toggleTheme = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));

  // Resizable split-pane logic
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging.current) return;
      const newWidth = (e.clientX / window.innerWidth) * 100;
      if (newWidth >= 25 && newWidth <= 75) {
        setLeftWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        document.body.style.cursor = 'default';
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const startDrag = (e) => {
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
  };

  // Auto-scroll streaming output
  useEffect(() => {
    if (outputRef.current && outputTab === 'analysis' && isGenerating) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output, outputTab, isGenerating]);

  const saveToHistory = useCallback(
    (finalOutput, currentCode, currentTask, lang, healthScore) => {
      if (!finalOutput || finalOutput.includes('⚠️ **Error:**')) return;
      const taskObj = TASK_OPTIONS.find((t) => t.value === currentTask);
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        code: currentCode,
        task: currentTask,
        taskLabel: taskObj ? taskObj.shortLabel : currentTask,
        language: lang,
        healthScore,
        output: finalOutput,
      };
      setHistory((prev) => [entry, ...prev].slice(0, 20));
    },
    []
  );

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
  };

  const handleGenerate = useCallback(async () => {
    if (!code.trim() || isGenerating) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setOutput('');
    setOutputTab('analysis');

    const startTime = performance.now();
    let firstTokenTime = null;
    let streamedText = '';
    let blockedByGuardrail = false;

    setMetrics({ ttftMs: null, elapsedMs: 0, wordCount: 0, guardrailBlocked: false });

    try {
      const response = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          task,
          language: staticStats.language,
          targetLanguage,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Server returned ${response.status}`);
      }

      await readSSEStream(
        response,
        (parsed) => {
          if (parsed.guardrailBlocked) {
            blockedByGuardrail = true;
          }
          if (parsed.text) {
            if (firstTokenTime === null) {
              firstTokenTime = Math.round(performance.now() - startTime);
            }
            streamedText += parsed.text;
            setOutput(streamedText);
            setMetrics({
              ttftMs: firstTokenTime,
              elapsedMs: Math.round(performance.now() - startTime),
              wordCount: streamedText.trim().split(/\s+/).length,
              guardrailBlocked: blockedByGuardrail,
            });
          } else if (parsed.error) {
            streamedText += `\n\n**Error:** ${parsed.error}`;
            setOutput(streamedText);
          }
        },
        () => {
          setMetrics((prev) => ({
            ...prev,
            elapsedMs: Math.round(performance.now() - startTime),
          }));
        }
      );

      if (!blockedByGuardrail) {
        saveToHistory(streamedText, code, task, staticStats.language, staticStats.healthScore);
      }
    } catch (error) {
      if (error.name === 'AbortError') {
        setOutput((prev) => prev + '\n\n> ⏹️ *Generation stopped by user.*');
      } else {
        console.error('Fetch error:', error);
        setOutput((prev) => prev + '\n\n**Error:** Failed to connect to the backend server.');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  }, [code, task, targetLanguage, staticStats.language, staticStats.healthScore, isGenerating, saveToHistory]);

  const handleFollowup = async (e) => {
    e.preventDefault();
    if (!followupInput.trim() || !code.trim() || isGenerating) return;

    const question = followupInput.trim();
    setFollowupInput('');
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsGenerating(true);
    setOutputTab('analysis');

    const baseOutput = `${output}\n\n---\n\n### Follow-up: ${question}\n\n`;
    let followupText = '';
    setOutput(baseOutput);

    try {
      const response = await fetch('/api/followup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          previousOutput: output,
          question,
          language: staticStats.language,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error('Follow-up request failed');
      }

      await readSSEStream(
        response,
        (parsed) => {
          if (parsed.text) {
            followupText += parsed.text;
            setOutput(baseOutput + followupText);
          } else if (parsed.error) {
            followupText += `\n\n**Error:** ${parsed.error}`;
            setOutput(baseOutput + followupText);
          }
        },
        () => {}
      );
    } catch (error) {
      if (error.name !== 'AbortError') {
        setOutput((prev) => prev + '\n\n**Error:** Follow-up request failed.');
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  // Delegated copy handler for code blocks inside rendered markdown
  const handleOutputClick = async (e) => {
    const btn = e.target.closest('.copy-code-btn');
    if (!btn) return;
    const rawCode = decodeURIComponent(btn.getAttribute('data-code') || '');
    try {
      await navigator.clipboard.writeText(rawCode);
      btn.textContent = 'Copied!';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = 'Copy';
        btn.classList.remove('copied');
      }, 1600);
    } catch {
      // Clipboard blocked
    }
  };

  const handleCopyFullOutput = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopiedOutput(true);
      setTimeout(() => setCopiedOutput(false), 1600);
    } catch {
      // Ignore
    }
  };

  const handleExportMarkdown = () => {
    if (!output) return;
    const report =
      `# AI Code Refiner Report\n\n` +
      `- **Task:** ${task}\n` +
      `- **Detected Language:** ${staticStats.language}\n` +
      `- **Static Health Score:** ${staticStats.healthScore}/100\n` +
      `- **Cyclomatic Complexity:** ${staticStats.cyclomaticComplexity}\n\n` +
      `## Original Code\n\`\`\`${staticStats.language}\n${code}\n\`\`\`\n\n` +
      `## AI Analysis\n${output}\n`;

    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `code-refiner-${task}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setCode(ev.target.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSampleChange = (e) => {
    const sample = SAMPLE_SNIPPETS.find((s) => s.id === e.target.value);
    if (!sample) return;
    setCode(sample.code);
    setTask(sample.recommendedTask);
    setOutput('');
    setOutputTab('analysis');
  };

  const handleEditorKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleGenerate();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.target;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.substring(0, start) + '  ' + code.substring(end);
      setCode(next);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const syncGutterScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const healthTier =
    staticStats.healthScore >= 80 ? 'good' : staticStats.healthScore >= 55 ? 'warn' : 'bad';

  return (
    <>
      <header className="app-header">
        <div className="header-left-actions">
          <button
            type="button"
            className="header-pill-btn"
            onClick={() => setIsArchOpen(true)}
            title="View System Architecture & Live Health"
          >
            <Layers size={15} />
            <span>Architecture</span>
          </button>
          <button
            type="button"
            className="header-pill-btn"
            onClick={() => setIsHistoryOpen(true)}
            title="View Saved Analysis History"
          >
            <Clock size={15} />
            <span>History</span>
            {history.length > 0 && <span className="badge-pill">{history.length}</span>}
          </button>
        </div>

        <div className="header-center">
          <h1 className="app-title">AI Code Refiner</h1>
          <p className="app-subtitle">
            Static pre-analysis, real-time SSE streaming &amp; visual diff workbench
          </p>
        </div>

        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          aria-label="Toggle color theme"
        >
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </header>

      <main className="split-pane" style={{ '--left-width': `${leftWidth}%` }}>
        {/* Input Panel */}
        <section className="panel input-panel">
          <div className="panel-header">
            <div className="panel-title-wrap">
              <Code2 size={17} />
              <span>Code Workbench</span>
              {code.trim() && (
                <span className="badge-lang">{staticStats.language.toUpperCase()}</span>
              )}
            </div>

            <div className="editor-toolbar">
              <select
                className="sample-select"
                value=""
                onChange={handleSampleChange}
                disabled={isGenerating}
                aria-label="Load sample code"
              >
                <option value="" disabled>
                  Load Sample...
                </option>
                {SAMPLE_SNIPPETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>

              <input
                ref={fileInputRef}
                type="file"
                accept=".js,.jsx,.ts,.tsx,.py,.cpp,.cc,.c,.h,.java,.go,.rs,.sql,.html,.css,.txt"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isGenerating}
                title="Upload source file"
              >
                <Upload size={14} />
                <span>Upload</span>
              </button>

              {code && (
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => {
                    setCode('');
                    setOutput('');
                  }}
                  disabled={isGenerating}
                  title="Clear editor"
                  aria-label="Clear editor"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>

          {/* 6 Mode Pills */}
          <div className="mode-grid" role="radiogroup" aria-label="Analysis mode">
            {TASK_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`mode-pill ${task === opt.value ? 'active' : ''}`}
                onClick={() => setTask(opt.value)}
                disabled={isGenerating}
                title={opt.description}
              >
                {opt.shortLabel}
              </button>
            ))}
          </div>

          {task === 'convert' && (
            <div className="convert-bar">
              <label htmlFor="target-lang">Target Language:</label>
              <select
                id="target-lang"
                value={targetLanguage}
                onChange={(e) => setTargetLanguage(e.target.value)}
                disabled={isGenerating}
              >
                {TARGET_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Line-Numbered Editor */}
          <div className="code-editor-shell">
            <div className="line-gutter" ref={gutterRef} aria-hidden="true">
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i + 1} className="line-number">
                  {i + 1}
                </div>
              ))}
            </div>
            <textarea
              ref={textareaRef}
              id="code-input"
              className="code-textarea"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              onScroll={syncGutterScroll}
              placeholder="// Paste Python, JS, C++, Java, Go, or Rust code here (Ctrl+Enter to analyze)..."
              disabled={isGenerating}
              spellCheck={false}
            />
          </div>

          {/* Real-time Static Telemetry Bar */}
          <div className="telemetry-bar">
            <div className="telemetry-metrics">
              <span title="Executable Lines of Code">LOC: {staticStats.loc}</span>
              <span title="Estimated Cyclomatic Complexity">
                Complexity: {staticStats.cyclomaticComplexity}
              </span>
              <span title="Maximum Control Nesting Depth">Depth: {staticStats.maxNesting}</span>
              <span className={`health-badge health-${healthTier}`}>
                {staticStats.warnings.length === 0 ? (
                  <ShieldCheck size={13} />
                ) : (
                  <AlertTriangle size={13} />
                )}
                Health: {code.trim() ? `${staticStats.healthScore}/100` : '--'}
              </span>
            </div>

            {staticStats.warnings.length > 0 && (
              <button
                type="button"
                className="warning-toggle-btn"
                onClick={() => setShowWarnings((v) => !v)}
              >
                {staticStats.warnings.length} Static Alert
                {staticStats.warnings.length > 1 ? 's' : ''}
              </button>
            )}
          </div>

          {showWarnings && staticStats.warnings.length > 0 && (
            <div className="warnings-box">
              {staticStats.warnings.map((w, idx) => (
                <div key={idx} className={`warning-row sev-${w.severity}`}>
                  <span className="warning-line">L{w.line}</span>
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          )}

          {/* Action Row */}
          <div className="action-row">
            {isGenerating ? (
              <button type="button" className="btn-stop" onClick={handleStop}>
                <Square size={15} fill="currentColor" />
                <span>Stop Generating</span>
              </button>
            ) : (
              <button
                type="button"
                className="btn-primary"
                onClick={handleGenerate}
                disabled={!code.trim()}
              >
                <Sparkles size={16} />
                <span>
                  Run {TASK_OPTIONS.find((t) => t.value === task)?.shortLabel || 'Analysis'}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Resizable Divider */}
        <div className="resizer" onMouseDown={startDrag} title="Drag to resize panels">
          <span className="resizer-icon">⋮</span>
        </div>

        {/* Output Panel */}
        <section className="panel output-panel">
          <div className="panel-header">
            <div className="output-tabs">
              <button
                type="button"
                className={`tab-btn ${outputTab === 'analysis' ? 'active' : ''}`}
                onClick={() => setOutputTab('analysis')}
              >
                <FileText size={14} />
                <span>Analysis</span>
              </button>
              <button
                type="button"
                className={`tab-btn ${outputTab === 'diff' ? 'active' : ''}`}
                onClick={() => setOutputTab('diff')}
                disabled={!proposedCode}
                title={
                  proposedCode
                    ? 'Compare original vs refined code'
                    : 'Run Refactor, Debug, Complexity, or Convert to unlock Visual Diff'
                }
              >
                <GitCompare size={14} />
                <span>Visual Diff</span>
                {proposedCode && <span className="diff-ready-dot" />}
              </button>
            </div>

            <div className="output-actions">
              {output && (
                <>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={handleCopyFullOutput}
                    title="Copy full Markdown response"
                  >
                    {copiedOutput ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedOutput ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={handleExportMarkdown}
                    title="Download Markdown report"
                  >
                    <Download size={14} />
                    <span>.md</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Live Streaming Telemetry Strip */}
          {(isGenerating || metrics.elapsedMs !== null) && (
            <div className="stream-telemetry">
              <span className="stream-status">
                {isGenerating ? (
                  <>
                    <span className="pulse-dot" /> Streaming SSE...
                  </>
                ) : metrics.guardrailBlocked ? (
                  '🛡️ Blocked by Layer-1 Guardrail'
                ) : (
                  '✓ Completed'
                )}
              </span>
              <div className="stream-numbers">
                {metrics.ttftMs !== null && <span>TTFT: {metrics.ttftMs}ms</span>}
                {metrics.elapsedMs !== null && (
                  <span>Total: {(metrics.elapsedMs / 1000).toFixed(2)}s</span>
                )}
                {metrics.wordCount > 0 && <span>Words: {metrics.wordCount}</span>}
              </div>
            </div>
          )}

          {/* Output Body */}
          <div className="output-content" ref={outputRef} onClick={handleOutputClick}>
            {outputTab === 'diff' ? (
              <DiffViewer
                originalCode={code}
                proposedCode={proposedCode}
                language={staticStats.language}
                onApplyCode={(newCode) => {
                  setCode(newCode);
                  setOutputTab('analysis');
                }}
              />
            ) : output ? (
              <div
                className="markdown-body"
                dangerouslySetInnerHTML={{ __html: renderedHtml }}
              />
            ) : (
              <div className="placeholder-text">
                <Sparkles size={44} strokeWidth={1.2} />
                <p style={{ marginTop: '0.75rem' }}>
                  Paste a snippet or pick a sample preset, choose an AI mode, and hit{' '}
                  <strong>Ctrl + Enter</strong>.
                </p>
              </div>
            )}
          </div>

          {/* Follow-up Contextual Q&A */}
          {output && !metrics.guardrailBlocked && (
            <form className="followup-form" onSubmit={handleFollowup}>
              <input
                type="text"
                className="followup-input"
                value={followupInput}
                onChange={(e) => setFollowupInput(e.target.value)}
                placeholder="Ask a follow-up about this code (e.g. 'Make it iterative' or 'Explain line 4')..."
                disabled={isGenerating}
              />
              <button
                type="submit"
                className="followup-send"
                disabled={isGenerating || !followupInput.trim()}
                aria-label="Send follow-up question"
              >
                <Send size={15} />
              </button>
            </form>
          )}
        </section>
      </main>

      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onClearHistory={() => setHistory([])}
        onSelectEntry={(entry) => {
          setCode(entry.code);
          setTask(entry.task);
          setOutput(entry.output);
          setOutputTab('analysis');
          setMetrics({ ttftMs: null, elapsedMs: null, wordCount: 0, guardrailBlocked: false });
        }}
      />

      <ArchitectureModal isOpen={isArchOpen} onClose={() => setIsArchOpen(false)} />
    </>
  );
}

export default App;
