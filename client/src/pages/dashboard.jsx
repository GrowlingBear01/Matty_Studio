import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  FiPlus,
  FiLogOut,
  FiSearch,
  FiLayout,
  FiClock,
  FiTrash2,
  FiEdit2,
  FiCheck,
  FiX,
} from 'react-icons/fi';
import { BrandMark, ThemeToggle } from '../components/BrandMark';
import TemplatePreview from '../components/TemplatePreview';
import { useToast } from '../components/Toast';
import { templates } from '../editor/templates';
import { API_URL } from '../config';

const formatRelativeDate = (dateStr) => {
  if (!dateStr) return 'Recently';
  const date = new Date(dateStr);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

const DesignCard = ({ design, onSelectDesign, onRequestDelete, onRename }) => {
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(design.title || 'Untitled Design');

  const commitRename = async () => {
    const trimmed = draftTitle.trim() || 'Untitled Design';
    setEditing(false);
    if (trimmed !== design.title) {
      await onRename(design._id, trimmed);
    }
  };

  return (
    <div
      className="design-card"
      role="button"
      tabIndex={0}
      onClick={() => {
        if (!editing) onSelectDesign(design._id);
      }}
      onKeyDown={(e) => {
        if (!editing && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelectDesign(design._id);
        }
      }}
    >
      <div className="card-thumb-wrap">
        {design.thumbnailUrl ? (
          <img src={design.thumbnailUrl} alt={design.title} className="card-thumb" />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            <FiLayout size={28} />
          </div>
        )}
        <div className="card-thumb-overlay">
          <span className="card-open-pill">Open in Editor</span>
        </div>
        <div className="card-quick-actions" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className="card-action-btn"
            title="Rename design"
            onClick={() => {
              setDraftTitle(design.title || 'Untitled Design');
              setEditing(true);
            }}
          >
            <FiEdit2 size={13} />
          </button>
          <button
            type="button"
            className="card-action-btn danger"
            title="Delete design"
            onClick={() => onRequestDelete(design)}
          >
            <FiTrash2 size={13} />
          </button>
        </div>
      </div>

      <div className="card-body">
        {editing ? (
          <div className="card-rename-row" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              className="form-input"
              style={{ height: '30px', padding: '0 8px', fontSize: '13px' }}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitRename();
                if (e.key === 'Escape') setEditing(false);
              }}
              autoFocus
            />
            <button type="button" className="icon-btn" style={{ width: '28px', height: '28px', color: 'var(--success)' }} onClick={commitRename} title="Save name">
              <FiCheck size={14} />
            </button>
            <button type="button" className="icon-btn" style={{ width: '28px', height: '28px' }} onClick={() => setEditing(false)} title="Cancel">
              <FiX size={14} />
            </button>
          </div>
        ) : (
          <h3 className="card-title">{design.title || 'Untitled Design'}</h3>
        )}
        <p className="card-date" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <FiClock size={12} />
          {formatRelativeDate(design.updatedAt || design.createdAt)}
          {design.jsonData?.canvasWidth && design.jsonData?.canvasHeight && (
            <span className="card-size-pill">
              {design.jsonData.canvasWidth}×{design.jsonData.canvasHeight}
            </span>
          )}
        </p>
      </div>
    </div>
  );
};

const Dashboard = ({ user, onSelectDesign, onBackToEditor, onSelectTemplate, onLogout }) => {
  const [designs, setDesigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    const fetchDesigns = async () => {
      try {
        const token = user?.token;
        if (!token) {
          setError('Authentication error. Please log in again.');
          setLoading(false);
          return;
        }
        const res = await axios.get(`${API_URL}/designs/my-designs`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setDesigns(res.data || []);
      } catch (err) {
        setError('Unable to load your saved designs right now. Is the backend server running?');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDesigns();
  }, [user]);

  const handleRename = async (id, newTitle) => {
    try {
      const res = await axios.put(
        `${API_URL}/designs/${id}`,
        { title: newTitle },
        { headers: { Authorization: `Bearer ${user?.token}` } }
      );
      setDesigns((prev) => prev.map((d) => (d._id === id ? { ...d, title: res.data.title, updatedAt: res.data.updatedAt } : d)));
      toast.success('Design renamed');
    } catch (err) {
      console.error(err);
      toast.error('Failed to rename design');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    try {
      await axios.delete(`${API_URL}/designs/${deleteTarget._id}`, {
        headers: { Authorization: `Bearer ${user?.token}` },
      });
      setDesigns((prev) => prev.filter((d) => d._id !== deleteTarget._id));
      toast.success(`Deleted "${deleteTarget.title || 'Untitled Design'}"`);
      setDeleteTarget(null);
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete design');
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredDesigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return designs;
    return designs.filter((d) => (d.title || 'Untitled Design').toLowerCase().includes(q));
  }, [designs, search]);

  const username = user?.user?.username || 'Creator';
  const initial = username.charAt(0).toUpperCase();

  return (
    <div className="dashboard-container">
      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeleting) setDeleteTarget(null);
          }}
        >
          <div className="confirm-modal" role="dialog" aria-modal="true" aria-label="Delete design">
            <h3>Delete design?</h3>
            <p>
              <strong>"{deleteTarget.title || 'Untitled Design'}"</strong> will be permanently removed from your gallery.
            </p>
            <div className="confirm-actions">
              <button type="button" className="btn-secondary" disabled={isDeleting} onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button type="button" className="btn-danger-solid" disabled={isDeleting} onClick={confirmDelete}>
                <FiTrash2 size={14} />
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Navbar */}
      <header className="dashboard-header">
        <div className="header-left">
          <BrandMark size={30} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '17px', letterSpacing: '-0.02em' }}>
            Matty
          </span>
        </div>

        <div className="header-right">
          <ThemeToggle />
          <div className="user-pill">
            <span className="user-avatar">{initial}</span>
            <span>{username}</span>
          </div>
          <div className="divider-v" />
          <button type="button" onClick={onLogout} className="icon-btn danger" title="Sign out" aria-label="Sign out">
            <FiLogOut size={17} />
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        {/* Hero Banner */}
        <section className="dashboard-hero">
          <div>
            <h2>What will you design today, {username}?</h2>
            <p>Pick a canvas preset, jump into a template, or continue editing your saved work.</p>
          </div>
          <button type="button" onClick={onBackToEditor} className="btn-primary" style={{ height: '42px', padding: '0 20px' }}>
            <FiPlus size={18} />
            New Design
          </button>
        </section>

        {/* Quick-Start Templates */}
        <section>
          <div className="section-bar">
            <h3 className="section-title">
              Start from a template
              <span className="count-badge">{templates.length}</span>
            </h3>
          </div>

          <div className="templates-strip">
            <button type="button" onClick={onBackToEditor} className="blank-canvas-card">
              <FiPlus size={22} />
              <span>Blank Canvas</span>
              <span style={{ fontSize: '11px', fontWeight: 400, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                800 × 600
              </span>
            </button>

            {templates.slice(0, 4).map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                className="template-mini-card"
                onClick={() => onSelectTemplate(tpl)}
              >
                <TemplatePreview template={tpl} />
                <div className="template-mini-meta">
                  <span className="template-mini-name">{tpl.name}</span>
                  <span className="template-mini-tag">{tpl.category}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Saved Designs */}
        <section>
          <div className="section-bar">
            <h3 className="section-title">
              My Designs
              {!loading && !error && <span className="count-badge">{designs.length}</span>}
            </h3>

            {designs.length > 0 && (
              <div className="search-wrap">
                <span className="input-icon-left" style={{ top: '50%', transform: 'translateY(-50%)' }}>
                  <FiSearch size={14} />
                </span>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search designs..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            )}
          </div>

          {loading && (
            <div className="design-grid">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="skeleton-card" />
              ))}
            </div>
          )}

          {error && (
            <div className="empty-state" style={{ borderColor: 'rgba(244, 63, 94, 0.35)' }}>
              <p style={{ color: 'var(--danger)', margin: 0, fontWeight: 500 }}>{error}</p>
            </div>
          )}

          {!loading && !error && designs.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">
                <FiLayout size={24} />
              </div>
              <h3>No saved designs yet</h3>
              <p>Create your first artwork from scratch or pick a template above.</p>
              <button type="button" onClick={onBackToEditor} className="btn-primary">
                <FiPlus size={16} />
                Create your first design
              </button>
            </div>
          )}

          {!loading && !error && designs.length > 0 && filteredDesigns.length === 0 && (
            <div className="empty-state">
              <h3>No matches for "{search}"</h3>
              <p>Try a different keyword or clear the search box.</p>
              <button type="button" className="btn-secondary" onClick={() => setSearch('')}>
                Clear search
              </button>
            </div>
          )}

          {!loading && !error && filteredDesigns.length > 0 && (
            <div className="design-grid">
              {filteredDesigns.map((design) => (
                <DesignCard
                  key={design._id}
                  design={design}
                  onSelectDesign={onSelectDesign}
                  onRequestDelete={setDeleteTarget}
                  onRename={handleRename}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default Dashboard;
