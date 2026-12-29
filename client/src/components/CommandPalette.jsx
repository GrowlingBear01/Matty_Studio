import React, { useState, useEffect, useMemo } from 'react';
import { FiSearch, FiCornerDownLeft } from 'react-icons/fi';

export default function CommandPalette({ isOpen, onClose, actions }) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIdx(0);
    }
  }, [isOpen]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        (a.group || '').toLowerCase().includes(q) ||
        (a.keywords || '').toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        filtered[activeIdx].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, filtered, activeIdx, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      style={{ alignItems: 'flex-start', paddingTop: '12vh' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="cmd-input-row">
          <FiSearch size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            type="text"
            className="cmd-input"
            placeholder="Type a command, shape, export, or toggle..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <span className="kbd">Esc</span>
        </div>

        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div className="cmd-empty">No commands match "{query}"</div>
          ) : (
            filtered.map((action, idx) => (
              <button
                key={action.id}
                type="button"
                className={`cmd-item ${idx === activeIdx ? 'active' : ''}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  action.run();
                  onClose();
                }}
              >
                <span className="cmd-item-icon">{action.icon}</span>
                <span className="cmd-item-label">{action.label}</span>
                <span className="cmd-item-group">{action.group}</span>
                {idx === activeIdx && <FiCornerDownLeft size={12} style={{ color: 'var(--accent-text)' }} />}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
