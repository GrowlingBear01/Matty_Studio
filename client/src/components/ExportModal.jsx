import React, { useState } from 'react';
import { FiX, FiDownload } from 'react-icons/fi';

const FORMATS = [
  { id: 'pptx', label: 'PowerPoint (.pptx)', desc: 'Editable slides & text' },
  { id: 'pdf', label: 'PDF', desc: 'Multi-page print-ready PDF' },
  { id: 'zip', label: 'ZIP of PNGs', desc: 'Every slide as PNG in .zip' },
  { id: 'svg', label: 'SVG (Vector)', desc: 'Clean scalable vector file' },
  { id: 'png', label: 'PNG', desc: 'Current slide, lossless' },
  { id: 'jpeg', label: 'JPEG', desc: 'Current slide, compact' },
  { id: 'webp', label: 'WebP', desc: 'Current slide, modern web' },
];

const SCALES = [1, 2, 3];

export default function ExportModal({
  isOpen,
  onClose,
  canvasWidth,
  canvasHeight,
  title,
  slideCount = 1,
  isExporting,
  onExport,
}) {
  const [format, setFormat] = useState('png');
  const [scale, setScale] = useState(2);
  const [transparent, setTransparent] = useState(false);
  const [quality, setQuality] = useState(0.92);

  if (!isOpen) return null;

  const supportsTransparency = format === 'png' || format === 'webp';
  const supportsQuality = format === 'jpeg' || format === 'webp';
  const outW = canvasWidth * scale;
  const outH = canvasHeight * scale;

  const handleSubmit = () => {
    onExport({
      format,
      scale,
      transparent: supportsTransparency && transparent,
      quality,
    });
  };

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExporting) onClose();
      }}
    >
      <div className="export-modal" role="dialog" aria-modal="true" aria-label="Export settings">
        <div className="modal-header">
          <div>
            <h2>Export Design</h2>
            <p>
              {title || 'Untitled Design'}
              {slideCount > 1 ? ` · ${slideCount} slides` : ''}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <FiX size={18} />
          </button>
        </div>

        <div className="export-modal-body">
          <div className="field-group">
            <label className="field-label">Format</label>
            <div className="export-format-grid">
              {FORMATS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`preset-chip ${format === f.id ? 'active' : ''}`}
                  onClick={() => setFormat(f.id)}
                >
                  <strong>{f.label}</strong>
                  <span>{f.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Resolution Scale</span>
              <span className="field-value-mono">
                {outW} × {outH} px
              </span>
            </label>
            <div className="scale-btn-row">
              {SCALES.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`toggle-btn ${scale === s ? 'active' : ''}`}
                  style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 600 }}
                  onClick={() => setScale(s)}
                >
                  {s}×
                </button>
              ))}
            </div>
          </div>

          {supportsTransparency && (
            <div className="field-label" style={{ padding: '4px 0' }}>
              <span>Transparent background</span>
              <button
                type="button"
                className={`pill-toggle ${transparent ? 'active' : ''}`}
                onClick={() => setTransparent((v) => !v)}
              >
                {transparent ? 'On' : 'Off'}
              </button>
            </div>
          )}

          {supportsQuality && (
            <div className="field-group">
              <label className="field-label">
                <span>Quality</span>
                <span className="field-value-mono">{Math.round(quality * 100)}%</span>
              </label>
              <input
                type="range"
                className="range-slider"
                min={0.5}
                max={1}
                step={0.02}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
              />
            </div>
          )}
        </div>

        <div className="export-modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={isExporting}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleSubmit} disabled={isExporting}>
            <FiDownload size={14} />
            {isExporting ? 'Exporting...' : `Export ${format.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
}
