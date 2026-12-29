import React, { useState, useEffect } from 'react';
import { FiX, FiChevronLeft, FiChevronRight, FiPlay, FiPause, FiFileText } from 'react-icons/fi';
import TemplatePreview from './TemplatePreview';

export default function PresentModal({
  isOpen,
  onClose,
  slides,
  initialIndex = 0,
  canvasWidth,
  canvasHeight,
  title,
}) {
  const [index, setIndex] = useState(initialIndex);
  const [autoPlay, setAutoPlay] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIndex(initialIndex);
      setAutoPlay(false);
    }
  }, [isOpen, initialIndex]);

  useEffect(() => {
    if (!isOpen || !autoPlay || slides.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 5000);
    return () => clearInterval(id);
  }, [isOpen, autoPlay, slides.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, slides.length, onClose]);

  if (!isOpen || !slides.length) return null;

  const slide = slides[Math.min(index, slides.length - 1)];
  const progress = ((index + 1) / slides.length) * 100;

  return (
    <div className="present-overlay" role="dialog" aria-modal="true" aria-label="Presentation mode">
      <div className="present-topbar">
        <span className="present-title">{title || 'Presentation'}</span>
        <span className="present-counter">
          {index + 1} / {slides.length}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className={`present-close-btn ${autoPlay ? 'is-on' : ''}`}
            onClick={() => setAutoPlay((v) => !v)}
            title="Auto-play slides every 5 seconds"
          >
            {autoPlay ? <FiPause size={14} /> : <FiPlay size={14} />}
            <span>{autoPlay ? 'Pause' : 'Auto-play'}</span>
          </button>
          <button
            type="button"
            className={`present-close-btn ${showNotes ? 'is-on' : ''}`}
            onClick={() => setShowNotes((v) => !v)}
            title="Toggle speaker notes"
          >
            <FiFileText size={14} />
            <span>Notes</span>
          </button>
          <button type="button" className="present-close-btn" onClick={onClose} title="Exit (Esc)">
            <FiX size={18} />
            <span>Exit</span>
          </button>
        </div>
      </div>

      <div
        className="present-stage-wrap"
        onClick={() => {
          if (index < slides.length - 1) setIndex((i) => i + 1);
        }}
      >
        <div
          key={slide.id || index}
          className="present-slide-frame"
          style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}
        >
          <TemplatePreview
            template={{
              id: `present-${slide.id || index}`,
              name: slide.name || `Slide ${index + 1}`,
              canvasWidth,
              canvasHeight,
              objects: [
                {
                  id: `present-bg-${index}`,
                  type: 'shape',
                  shapeType: 'rect',
                  x: 0,
                  y: 0,
                  width: canvasWidth,
                  height: canvasHeight,
                  fill: slide.canvasBg || '#ffffff',
                },
                ...(slide.objects || []).filter((o) => !o.hidden),
              ],
            }}
          />
        </div>
      </div>

      {showNotes && (
        <div className="present-notes-bar">
          <strong>Speaker Notes:</strong>{' '}
          {slide.notes?.trim() ? slide.notes : 'No notes added for this slide yet.'}
        </div>
      )}

      <div className="present-controls">
        <button
          type="button"
          className="present-nav-btn"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          aria-label="Previous slide"
        >
          <FiChevronLeft size={20} />
        </button>
        <div className="present-progress-track">
          <div className="present-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <button
          type="button"
          className="present-nav-btn"
          disabled={index === slides.length - 1}
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          aria-label="Next slide"
        >
          <FiChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
