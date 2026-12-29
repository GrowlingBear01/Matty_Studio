import React from 'react';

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

// Renders a crisp SVG thumbnail straight from a template's Konva objects array.
export default function TemplatePreview({ template }) {
  const cw = template.canvasWidth || 800;
  const ch = template.canvasHeight || 600;
  const gradients = [];

  template.objects.forEach((obj) => {
    if (obj.type === 'shape' && (obj.fillType === 'linear' || obj.fillType === 'radial')) {
      const gradId = `grad-${template.id}-${obj.id}`;
      if (obj.fillType === 'radial') {
        gradients.push(
          <radialGradient key={gradId} id={gradId} cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor={obj.gradientStart || obj.fill || '#6366f1'} />
            <stop offset="100%" stopColor={obj.gradientEnd || '#ec4899'} />
          </radialGradient>
        );
      } else {
        const angle = ((obj.gradientAngle ?? 45) * Math.PI) / 180;
        const x1 = 50 - Math.cos(angle) * 50;
        const y1 = 50 - Math.sin(angle) * 50;
        const x2 = 50 + Math.cos(angle) * 50;
        const y2 = 50 + Math.sin(angle) * 50;
        gradients.push(
          <linearGradient key={gradId} id={gradId} x1={`${x1}%`} y1={`${y1}%`} x2={`${x2}%`} y2={`${y2}%`}>
            <stop offset="0%" stopColor={obj.gradientStart || obj.fill || '#6366f1'} />
            <stop offset="100%" stopColor={obj.gradientEnd || '#ec4899'} />
          </linearGradient>
        );
      }
    }
  });

  const getFill = (obj) => {
    if (obj.fillType === 'linear' || obj.fillType === 'radial') {
      return `url(#grad-${template.id}-${obj.id})`;
    }
    return obj.fill;
  };

  return (
    <svg
      viewBox={`0 0 ${cw} ${ch}`}
      width="100%"
      preserveAspectRatio="xMidYMid slice"
      style={{ display: 'block', aspectRatio: '4 / 3', background: '#ffffff' }}
      aria-label={`${template.name} preview`}
    >
      {gradients.length > 0 && <defs>{gradients}</defs>}

      {template.objects.map((obj) => {
        if (obj.type === 'shape' && obj.shapeType === 'rect') {
          return (
            <rect
              key={obj.id}
              x={obj.x}
              y={obj.y}
              width={obj.width}
              height={obj.height}
              rx={obj.cornerRadius || 0}
              ry={obj.cornerRadius || 0}
              fill={getFill(obj)}
              stroke={obj.stroke || 'none'}
              strokeWidth={obj.strokeWidth || 0}
              opacity={obj.opacity ?? 1}
            />
          );
        }
        if (obj.type === 'shape' && obj.shapeType === 'circle') {
          return (
            <circle
              key={obj.id}
              cx={obj.x}
              cy={obj.y}
              r={obj.radius}
              fill={getFill(obj)}
              stroke={obj.stroke || 'none'}
              strokeWidth={obj.strokeWidth || 0}
              opacity={obj.opacity ?? 1}
            />
          );
        }
        if (obj.type === 'shape' && obj.shapeType === 'star') {
          return (
            <polygon
              key={obj.id}
              points={starPoints(obj.x, obj.y, obj.numPoints || 5, obj.outerRadius || 60, obj.innerRadius || 30)}
              fill={getFill(obj)}
              opacity={obj.opacity ?? 1}
            />
          );
        }
        if (obj.type === 'shape' && obj.shapeType === 'triangle') {
          return (
            <polygon
              key={obj.id}
              points={trianglePoints(obj.x, obj.y, obj.radius || 60)}
              fill={getFill(obj)}
              opacity={obj.opacity ?? 1}
            />
          );
        }
        if (obj.type === 'shape' && obj.shapeType === 'line') {
          const pts = obj.points || [0, 0, 100, 0];
          return (
            <line
              key={obj.id}
              x1={obj.x + pts[0]}
              y1={obj.y + pts[1]}
              x2={obj.x + pts[2]}
              y2={obj.y + pts[3]}
              stroke={obj.stroke || '#000000'}
              strokeWidth={obj.strokeWidth || 2}
              strokeLinecap="round"
              opacity={obj.opacity ?? 1}
            />
          );
        }
        if (obj.type === 'text') {
          const lines = String(obj.text || '').split('\n');
          const fontStyle = obj.fontStyle || 'normal';
          const isBold = fontStyle.includes('bold');
          const isItalic = fontStyle.includes('italic');
          const lineHeight = (obj.fontSize || 24) * (obj.lineHeight || 1.2);
          const align = obj.align || 'left';
          const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
          const textX =
            align === 'center'
              ? obj.x + (obj.width || 0) / 2
              : align === 'right'
              ? obj.x + (obj.width || 0)
              : obj.x;

          return (
            <text
              key={obj.id}
              x={textX}
              y={obj.y + (obj.fontSize || 24) * 0.88}
              fill={obj.fill || '#000000'}
              fontSize={obj.fontSize || 24}
              fontFamily={obj.fontFamily || 'Arial'}
              fontWeight={isBold ? 700 : 400}
              fontStyle={isItalic ? 'italic' : 'normal'}
              textAnchor={anchor}
              letterSpacing={obj.letterSpacing || 0}
            >
              {lines.map((line, i) => (
                <tspan key={i} x={textX} dy={i === 0 ? 0 : lineHeight}>
                  {line}
                </tspan>
              ))}
            </text>
          );
        }
        return null;
      })}
    </svg>
  );
}
