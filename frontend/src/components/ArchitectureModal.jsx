import { useEffect, useState } from 'react';
import { X, ShieldCheck, Cpu, Zap, GitBranch, Layers } from 'lucide-react';

export default function ArchitectureModal({ isOpen, onClose }) {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => setHealth(data))
      .catch(() => setHealth({ status: 'unreachable' }));
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="arch-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="drawer-header">
          <div className="drawer-title-group">
            <Layers size={18} />
            <h2>System Architecture &amp; Viva Overview</h2>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="arch-body">
          <div className="arch-pipeline">
            <div className="arch-node">
              <Cpu size={18} />
              <strong>1. Static Pre-Analyzer</strong>
              <span>Client-side O(n) AST/heuristic check for language, LOC, cyclomatic complexity &amp; SAST risks (0 tokens).</span>
            </div>
            <div className="arch-arrow">→</div>
            <div className="arch-node">
              <ShieldCheck size={18} />
              <strong>2. Dual-Layer Guardrail</strong>
              <span>Layer-1 deterministic prompt-injection &amp; non-code filter + Layer-2 strict Gemini persona isolation.</span>
            </div>
            <div className="arch-arrow">→</div>
            <div className="arch-node">
              <Zap size={18} />
              <strong>3. Native SSE Stream</strong>
              <span>Express 5 streams Gemini 2.5 Flash tokens via chunked transfer encoding with AbortController support.</span>
            </div>
            <div className="arch-arrow">→</div>
            <div className="arch-node">
              <GitBranch size={18} />
              <strong>4. Visual Diff &amp; Patch</strong>
              <span>Myers line-diff engine renders +/- hunks, exports .patch/.md, and applies fixes in-place.</span>
            </div>
          </div>

          <div className="arch-status-card">
            <h3>Live Backend Diagnostics (<code>GET /api/health</code>)</h3>
            {health ? (
              <div className="arch-grid">
                <div>
                  <span className="meta-label">Status:</span>{' '}
                  <strong className={health.status === 'ok' ? 'text-ok' : 'text-err'}>
                    {health.status}
                  </strong>
                </div>
                <div>
                  <span className="meta-label">AI Model:</span> <code>{health.model || 'N/A'}</code>
                </div>
                <div>
                  <span className="meta-label">API Key Isolated:</span>{' '}
                  <strong>{health.apiKeyConfigured ? 'Yes (Backend .env)' : 'Not Set'}</strong>
                </div>
                <div>
                  <span className="meta-label">Shortcut:</span> <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to Run
                </div>
              </div>
            ) : (
              <p className="meta-label">Checking backend...</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
