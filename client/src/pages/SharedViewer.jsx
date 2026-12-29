import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { FiChevronLeft, FiChevronRight, FiPlay, FiArrowLeft } from 'react-icons/fi';
import { BrandMark, ThemeToggle } from '../components/BrandMark';
import TemplatePreview from '../components/TemplatePreview';
import PresentModal from '../components/PresentModal';
import { API_URL } from '../config';

export default function SharedViewer({ designId, onExit }) {
  const [design, setDesign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPresenting, setIsPresenting] = useState(false);

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${API_URL}/designs/${designId}`)
      .then((res) => {
        setDesign(res.data);
        setSlideIdx(0);
      })
      .catch(() => setError('This shared design could not be found or is unavailable.'))
      .finally(() => setLoading(false));
  }, [designId]);

  const data = design?.jsonData || {};
  const canvasWidth = data.canvasWidth || 800;
  const canvasHeight = data.canvasHeight || 600;
  const slides =
    Array.isArray(data.slides) && data.slides.length > 0
      ? data.slides
      : [{ id: 's-1', name: 'Slide 1', canvasBg: data.canvasBg || '#ffffff', objects: data.objects || [] }];

  const current = slides[Math.min(slideIdx, slides.length - 1)];

  return (
    <div className="shared-viewer">
      <PresentModal
        isOpen={isPresenting}
        onClose={() => setIsPresenting(false)}
        slides={slides}
        initialIndex={slideIdx}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        title={design?.title}
      />

      <header className="dashboard-header">
        <div className="header-left">
          <BrandMark size={28} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '16px' }}>Matty</span>
          <div className="divider-v" />
          <span style={{ fontSize: '14px', fontWeight: 600 }}>{design?.title || 'Shared Design'}</span>
          {slides.length > 1 && <span className="count-badge">{slides.length} slides</span>}
        </div>
        <div className="header-right">
          {design && (
            <button type="button" className="btn-primary" style={{ height: '34px' }} onClick={() => setIsPresenting(true)}>
              <FiPlay size={14} /> Present
            </button>
          )}
          <ThemeToggle />
          <button type="button" className="btn-secondary" style={{ height: '34px' }} onClick={onExit}>
            <FiArrowLeft size={14} /> Open App
          </button>
        </div>
      </header>

      <main className="shared-viewer-main">
        {loading && <p style={{ color: 'var(--text-secondary)' }}>Loading shared design...</p>}
        {error && <div className="auth-error">{error}</div>}
        {!loading && !error && design && (
          <>
            <div className="shared-canvas-card" style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }}>
              <TemplatePreview
                template={{
                  id: `shared-${current.id || slideIdx}`,
                  name: design.title,
                  canvasWidth,
                  canvasHeight,
                  objects: [
                    {
                      id: `sh-bg-${slideIdx}`,
                      type: 'shape',
                      shapeType: 'rect',
                      x: 0,
                      y: 0,
                      width: canvasWidth,
                      height: canvasHeight,
                      fill: current.canvasBg || '#ffffff',
                    },
                    ...(current.objects || []).filter((o) => !o.hidden),
                  ],
                }}
              />
            </div>

            {slides.length > 1 && (
              <div className="shared-nav">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={slideIdx === 0}
                  onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                >
                  <FiChevronLeft size={15} /> Prev
                </button>
                <span className="zoom-meta" style={{ fontSize: '13px' }}>
                  Slide {slideIdx + 1} of {slides.length}
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={slideIdx === slides.length - 1}
                  onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                >
                  Next <FiChevronRight size={15} />
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
