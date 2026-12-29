// Exports Matty multi-slide decks as TRUE EDITABLE PowerPoint (.pptx) files
// with native text boxes, vector shapes, and images.

import PptxGenJS from 'pptxgenjs';

const cleanHex = (c, fallback = '000000') => {
  if (!c || typeof c !== 'string') return fallback;
  const trimmed = c.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.slice(1).toUpperCase();
  if (/^#[0-9a-f]{3}$/i.test(trimmed)) {
    const h = trimmed.slice(1);
    return `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`.toUpperCase();
  }
  return fallback;
};

export async function exportEditablePptx({ slides, canvasWidth, canvasHeight, title }) {
  const pptx = new PptxGenJS();
  pptx.title = title || 'Matty Presentation';

  const isWide = canvasWidth / canvasHeight >= 1.5;
  pptx.layout = isWide ? 'LAYOUT_WIDE' : 'LAYOUT_4x3';
  const slideW = isWide ? 13.333 : 10;
  const slideH = 7.5;

  const sx = slideW / canvasWidth;
  const sy = slideH / canvasHeight;
  const ptScale = (sy * 72); // 1 inch = 72 pt

  slides.forEach((s) => {
    const slide = pptx.addSlide();
    slide.background = { color: cleanHex(s.canvasBg, 'FFFFFF') };

    (s.objects || []).forEach((obj) => {
      if (obj.hidden) return;
      const transparency = obj.opacity !== undefined ? Math.round((1 - obj.opacity) * 100) : 0;

      if (obj.type === 'shape') {
        const fillHex = cleanHex(obj.gradientStart || obj.fill, '6366F1');
        const lineOpts =
          obj.stroke && obj.strokeWidth > 0
            ? { color: cleanHex(obj.stroke, '0F172A'), width: Math.max(0.5, obj.strokeWidth * sy * 72 * 0.65) }
            : { type: 'none' };

        if (obj.shapeType === 'rect') {
          const isRounded = (obj.cornerRadius || 0) > 0;
          const shapeName = isRounded ? pptx.ShapeType.roundRect : pptx.ShapeType.rect;
          slide.addShape(shapeName, {
            x: (obj.x || 0) * sx,
            y: (obj.y || 0) * sy,
            w: Math.max(0.05, (obj.width || 100) * sx),
            h: Math.max(0.05, (obj.height || 100) * sy),
            fill: { color: fillHex, transparency },
            line: lineOpts,
            rotate: obj.rotation || 0,
            rectRadius: isRounded ? Math.min(0.5, (obj.cornerRadius || 0) / Math.min(obj.width || 100, obj.height || 100)) : undefined,
          });
        } else if (obj.shapeType === 'circle') {
          const r = obj.radius || 50;
          slide.addShape(pptx.ShapeType.ellipse, {
            x: ((obj.x || 0) - r) * sx,
            y: ((obj.y || 0) - r) * sy,
            w: r * 2 * sx,
            h: r * 2 * sy,
            fill: { color: fillHex, transparency },
            line: lineOpts,
            rotate: obj.rotation || 0,
          });
        } else if (obj.shapeType === 'triangle') {
          const r = obj.radius || 60;
          slide.addShape(pptx.ShapeType.triangle, {
            x: ((obj.x || 0) - r) * sx,
            y: ((obj.y || 0) - r) * sy,
            w: r * 2 * sx,
            h: r * 2 * sy,
            fill: { color: fillHex, transparency },
            line: lineOpts,
            rotate: obj.rotation || 0,
          });
        } else if (obj.shapeType === 'star') {
          const r = obj.outerRadius || 60;
          slide.addShape(pptx.ShapeType.star5, {
            x: ((obj.x || 0) - r) * sx,
            y: ((obj.y || 0) - r) * sy,
            w: r * 2 * sx,
            h: r * 2 * sy,
            fill: { color: fillHex, transparency },
            line: lineOpts,
            rotate: obj.rotation || 0,
          });
        } else if (obj.shapeType === 'line') {
          const pts = obj.points || [0, 0, 200, 0];
          const x1 = (obj.x || 0) + pts[0];
          const y1 = (obj.y || 0) + pts[1];
          const x2 = (obj.x || 0) + pts[2];
          const y2 = (obj.y || 0) + pts[3];
          slide.addShape(pptx.ShapeType.line, {
            x: Math.min(x1, x2) * sx,
            y: Math.min(y1, y2) * sy,
            w: Math.max(0.05, Math.abs(x2 - x1) * sx),
            h: Math.max(0.01, Math.abs(y2 - y1) * sy),
            line: { color: cleanHex(obj.stroke, '0F172A'), width: Math.max(1, (obj.strokeWidth || 3) * sy * 48) },
          });
        }
      } else if (obj.type === 'text') {
        const fontStyle = obj.fontStyle || 'normal';
        const isBold = fontStyle.includes('bold');
        const isItalic = fontStyle.includes('italic');
        const boxW = (obj.width || Math.max(300, canvasWidth * 0.5)) * sx;
        const lines = String(obj.text || '').split('\n').length;
        const fontSizePt = Math.max(8, (obj.fontSize || 24) * ptScale);
        const boxH = Math.max(0.35, lines * ((obj.fontSize || 24) * (obj.lineHeight || 1.25)) * sy * 1.15);

        slide.addText(String(obj.text || ''), {
          x: (obj.x || 0) * sx,
          y: (obj.y || 0) * sy,
          w: boxW,
          h: boxH,
          fontFace: obj.fontFamily || 'Arial',
          fontSize: fontSizePt,
          color: cleanHex(obj.fill, '0F172A'),
          bold: isBold,
          italic: isItalic,
          align: obj.align || 'left',
          valign: 'top',
          margin: 0,
          rotate: obj.rotation || 0,
          charSpacing: (obj.letterSpacing || 0) * ptScale,
          transparency,
        });
      } else if (obj.type === 'image' && obj.src) {
        try {
          slide.addImage({
            path: obj.src,
            x: (obj.x || 0) * sx,
            y: (obj.y || 0) * sy,
            w: (obj.width || 200) * sx,
            h: (obj.height || 200) * sy,
            rotate: obj.rotation || 0,
            transparency,
          });
        } catch {
          // skip unreadable image URLs gracefully
        }
      }
    });
  });

  const safeName = (title || 'matty-presentation').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  await pptx.writeFile({ fileName: `${safeName}.pptx` });
}
