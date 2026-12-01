import { useMemo } from 'react';
import { diffLines, createPatch } from 'diff';
import { Check, Download, GitCompare } from 'lucide-react';

export default function DiffViewer({ originalCode, proposedCode, language, onApplyCode }) {
  const { hunks, stats, patchText } = useMemo(() => {
    const changes = diffLines(originalCode || '', proposedCode || '');
    let added = 0;
    let removed = 0;
    let oldLine = 1;
    let newLine = 1;
    const rows = [];

    for (const part of changes) {
      const lines = part.value.split('\n');
      // diffLines includes a trailing empty element when value ends with \n
      if (lines[lines.length - 1] === '') lines.pop();

      for (const text of lines) {
        if (part.added) {
          added += 1;
          rows.push({ type: 'add', oldNum: '', newNum: newLine++, text });
        } else if (part.removed) {
          removed += 1;
          rows.push({ type: 'del', oldNum: oldLine++, newNum: '', text });
        } else {
          rows.push({ type: 'ctx', oldNum: oldLine++, newNum: newLine++, text });
        }
      }
    }

    const patch = createPatch(
      `snippet.${language === 'auto' ? 'txt' : language}`,
      originalCode || '',
      proposedCode || '',
      'original',
      'refined'
    );

    return {
      hunks: rows,
      stats: { added, removed },
      patchText: patch,
    };
  }, [originalCode, proposedCode, language]);

  const handleDownloadPatch = () => {
    const blob = new Blob([patchText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ai-code-refiner.patch';
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!proposedCode) {
    return (
      <div className="placeholder-text">
        <GitCompare size={42} strokeWidth={1.3} />
        <p style={{ marginTop: '0.75rem' }}>
          No refactored or fixed code block detected yet. Run <strong>Refactor</strong>, <strong>Find Bugs</strong>,{' '}
          <strong>Complexity</strong>, or <strong>Convert</strong> to view a live line-by-line diff.
        </p>
      </div>
    );
  }

  return (
    <div className="diff-container">
      <div className="diff-toolbar">
        <div className="diff-stats">
          <span className="diff-stat-add">+{stats.added} added</span>
          <span className="diff-stat-del">-{stats.removed} removed</span>
        </div>
        <div className="diff-actions">
          <button type="button" className="btn-secondary btn-sm" onClick={handleDownloadPatch}>
            <Download size={14} />
            <span>Download .patch</span>
          </button>
          <button type="button" className="btn-apply btn-sm" onClick={() => onApplyCode(proposedCode)}>
            <Check size={14} />
            <span>Apply to Editor</span>
          </button>
        </div>
      </div>

      <div className="diff-lines" role="region" aria-label="Visual code diff">
        {hunks.map((row, index) => (
          <div key={index} className={`diff-row diff-${row.type}`}>
            <span className="diff-ln">{row.oldNum}</span>
            <span className="diff-ln">{row.newNum}</span>
            <span className="diff-sign">
              {row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' '}
            </span>
            <code className="diff-code">{row.text || ' '}</code>
          </div>
        ))}
      </div>
    </div>
  );
}
