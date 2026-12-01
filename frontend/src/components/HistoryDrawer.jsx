import { Clock, Trash2, X, ArrowUpRight } from 'lucide-react';

export default function HistoryDrawer({ isOpen, onClose, history, onSelectEntry, onClearHistory }) {
  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <aside
        className="history-drawer"
        onClick={(e) => e.stopPropagation()}
        aria-label="Analysis History"
      >
        <div className="drawer-header">
          <div className="drawer-title-group">
            <Clock size={18} />
            <h2>Analysis History</h2>
            <span className="badge-pill">{history.length}</span>
          </div>
          <div className="drawer-header-actions">
            {history.length > 0 && (
              <button
                type="button"
                className="btn-icon-text"
                onClick={onClearHistory}
                title="Clear all history"
              >
                <Trash2 size={15} />
                <span>Clear</span>
              </button>
            )}
            <button type="button" className="btn-icon" onClick={onClose} aria-label="Close history">
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {history.length === 0 ? (
            <div className="drawer-empty">
              <Clock size={36} strokeWidth={1.2} />
              <p>No saved analyses yet. Run an analysis to store it locally for quick comparison.</p>
            </div>
          ) : (
            history.map((item) => (
              <button
                key={item.id}
                type="button"
                className="history-item"
                onClick={() => {
                  onSelectEntry(item);
                  onClose();
                }}
              >
                <div className="history-item-top">
                  <div className="history-badges">
                    <span className="badge-task">{item.taskLabel}</span>
                    <span className="badge-lang">{item.language}</span>
                  </div>
                  <span className="history-time">
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <pre className="history-preview">
                  {item.code.split('\n').slice(0, 3).join('\n')}
                </pre>
                <div className="history-item-footer">
                  <span>Health: {item.healthScore}/100</span>
                  <span className="history-restore">
                    Restore <ArrowUpRight size={13} />
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
