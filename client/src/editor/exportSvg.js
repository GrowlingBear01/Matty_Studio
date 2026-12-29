// Exports the active Matty slide as a clean, scalable vector SVG file.

const escXml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function starPoints(cx, cy, numPoints, outerR, innerR) {
  const pts = [];
  const step = Math.PI / numPoints;
  for (let i = 0; i < numPoints * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = i * step - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

function trianglePoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 3; i++) {
    const angle = (i * 2 * Math.PI) / 3 - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export function buildSlideSvg({ objects, canvasWidth, canvasHeight, canvasBg }) {
  const defs = [];
  const nodes = [
    `  <rect x="0" y="0" width="${canvasWidth}" height="${canvasHeight}" fill="${escXml(canvasBg || '#ffffff')}" />`,
  ];

  (objects || []).forEach((obj) => {
    if (obj.hidden) return;
    const op = obj.opacity !== undefined && obj.opacity !== 1 ? ` opacity="${obj.opacity}"` : '';
    const rot = obj.rotation ? ` transform="rotate(${obj.rotation} ${obj.x || 0} ${obj.y || 0})"` : '';

    let fillAttr = escXml(obj.fill || '#6366f1');
    if (obj.type === 'shape' && (obj.fillType === 'linear' || obj.fillType === 'radial')) {
      const gid = `g_${String(obj.id).replace(/[^a-zA-Z0-9_-]/g, '')}`;
      if (obj.fillType === 'radial') {
        defs.push(
          `    <radialGradient id="${gid}" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="${escXml(obj.gradientStart || obj.fill || '#6366f1')}"/><stop offset="100%" stop-color="${escXml(obj.gradientEnd || '#ec4899')}"/></radialGradient>`
        );
      } else {
        const a = ((obj.gradientAngle ?? 45) * Math.PI) / 180;
        const x1 = (50 - Math.cos(a) * 50).toFixed(1);
        const y1 = (50 - Math.sin(a) * 50).toFixed(1);
        const x2 = (50 + Math.cos(a) * 50).toFixed(1);
        const y2 = (50 + Math.sin(a) * 50).toFixed(1);
        defs.push(
          `    <linearGradient id="${gid}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"><stop offset="0%" stop-color="${escXml(obj.gradientStart || obj.fill || '#6366f1')}"/><stop offset="100%" stop-color="${escXml(obj.gradientEnd || '#ec4899')}"/></linearGradient>`
        );
      }
      fillAttr = `url(#${gid})`;
    }

    const strokeAttr =
      obj.stroke && obj.strokeWidth > 0
        ? ` stroke="${escXml(obj.stroke)}" stroke-width="${obj.strokeWidth}"`
        : '';

    if (obj.type === 'shape' && obj.shapeType === 'rect') {
      const r = obj.cornerRadius || 0;
      nodes.push(
        `  <rect x="${obj.x || 0}" y="${obj.y || 0}" width="${obj.width || 100}" height="${obj.height || 100}" rx="${r}" ry="${r}" fill="${fillAttr}"${strokeAttr}${op}${rot} />`
      );
    } else if (obj.type === 'shape' && obj.shapeType === 'circle') {
      nodes.push(
        `  <circle cx="${obj.x || 0}" cy="${obj.y || 0}" r="${obj.radius || 50}" fill="${fillAttr}"${strokeAttr}${op}${rot} />`
      );
    } else if (obj.type === 'shape' && obj.shapeType === 'star') {
      nodes.push(
        `  <polygon points="${starPoints(obj.x || 0, obj.y || 0, obj.numPoints || 5, obj.outerRadius || 60, obj.innerRadius || 30)}" fill="${fillAttr}"${strokeAttr}${op}${rot} />`
      );
    } else if (obj.type === 'shape' && obj.shapeType === 'triangle') {
      nodes.push(
        `  <polygon points="${trianglePoints(obj.x || 0, obj.y || 0, obj.radius || 60)}" fill="${fillAttr}"${strokeAttr}${op}${rot} />`
      );
    } else if (obj.type === 'shape' && (obj.shapeType === 'line' || obj.shapeType === 'freehand')) {
      const pts = obj.points || [0, 0, 100, 0];
      const ox = obj.x || 0;
      const oy = obj.y || 0;
      let d = '';
      for (let i = 0; i < pts.length; i += 2) {
        d += `${i === 0 ? 'M' : 'L'}${(ox + pts[i]).toFixed(1)} ${(oy + pts[i + 1]).toFixed(1)} `;
      }
      nodes.push(
        `  <path d="${d.trim()}" fill="none" stroke="${escXml(obj.stroke || '#0f172a')}" stroke-width="${obj.strokeWidth || 3}" stroke-linecap="round" stroke-linejoin="round"${op}${rot} />`
      );
    } else if (obj.type === 'text') {
      const lines = String(obj.text || '').split('\n');
      const fontStyle = obj.fontStyle || 'normal';
      const weight = fontStyle.includes('bold') ? 700 : 400;
      const italic = fontStyle.includes('italic') ? ' font-style="italic"' : '';
      const lh = (obj.fontSize || 24) * (obj.lineHeight || 1.2);
      const align = obj.align || 'left';
      const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
      const tx =
        align === 'center'
          ? (obj.x || 0) + (obj.width || 0) / 2
          : align === 'right'
          ? (obj.x || 0) + (obj.width || 0)
          : obj.x || 0;
      const tspans = lines
        .map((line, i) => `<tspan x="${tx}" dy="${i === 0 ? 0 : lh.toFixed(1)}">${escXml(line)}</tspan>`)
        .join('');
      nodes.push(
        `  <text x="${tx}" y="${(obj.y || 0) + (obj.fontSize || 24) * 0.88}" fill="${escXml(obj.fill || '#000000')}" font-family="${escXml(obj.fontFamily || 'Arial')}" font-size="${obj.fontSize || 24}" font-weight="${weight}"${italic} text-anchor="${anchor}" letter-spacing="${obj.letterSpacing || 0}"${strokeAttr}${op}${rot}>${tspans}</text>`
      );
    } else if (obj.type === 'image' && obj.src) {
      nodes.push(
        `  <image href="${escXml(obj.src)}" x="${obj.x || 0}" y="${obj.y || 0}" width="${obj.width || 200}" height="${obj.height || 200}" preserveAspectRatio="none"${op}${rot} />`
      );
    }
  });

  const defsBlock = defs.length ? `  <defs>\n${defs.join('\n')}\n  </defs>\n` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${canvasWidth} ${canvasHeight}" width="${canvasWidth}" height="${canvasHeight}">\n${defsBlock}${nodes.join('\n')}\n</svg>`;
}

export function downloadSlideSvg(params, filename = 'matty-design.svg') {
  const svg = buildSlideSvg(params);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
