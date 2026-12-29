// Curated one-click theme palettes + Bar Chart SVG generator

export const brandPalettes = [
  {
    id: 'indigo-studio',
    name: 'Indigo Studio',
    bg: '#0b0f19',
    text: '#f8fafc',
    muted: '#94a3b8',
    primary: '#6366f1',
    accent: '#a855f7',
    font: 'Plus Jakarta Sans',
  },
  {
    id: 'earthen-editorial',
    name: 'Earthen Editorial',
    bg: '#faf7f2',
    text: '#2c2520',
    muted: '#6b5f55',
    primary: '#c26d4a',
    accent: '#3d4a3a',
    font: 'Playfair Display',
  },
  {
    id: 'neo-brutalist',
    name: 'Neo-Brutalist',
    bg: '#f3f3f0',
    text: '#000000',
    muted: '#475569',
    primary: '#ff5500',
    accent: '#ccff00',
    font: 'Bebas Neue',
  },
  {
    id: 'aurora-dark',
    name: 'Aurora Dark',
    bg: '#090d16',
    text: '#f1f5f9',
    muted: '#94a3b8',
    primary: '#06b6d4',
    accent: '#ec4899',
    font: 'Space Grotesk',
  },
  {
    id: 'oceanic-light',
    name: 'Oceanic Minimal',
    bg: '#f0f9ff',
    text: '#0c4a6e',
    muted: '#475569',
    primary: '#0284c7',
    accent: '#10b981',
    font: 'Poppins',
  },
  {
    id: 'sunset-ember',
    name: 'Sunset Ember',
    bg: '#2d1b3d',
    text: '#fff7ed',
    muted: '#fed7aa',
    primary: '#f97316',
    accent: '#f43f5e',
    font: 'Montserrat',
  },
];

export function buildBarChartSvg({ title = 'Quarterly Growth', rows = [], primary = '#6366f1', accent = '#ec4899', dark = false }) {
  const width = 640;
  const height = 400;
  const padL = 52;
  const padR = 32;
  const padT = 76;
  const padB = 58;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const safeRows = rows.length ? rows : [
    { label: 'Q1', value: 42 },
    { label: 'Q2', value: 68 },
    { label: 'Q3', value: 54 },
    { label: 'Q4', value: 92 },
  ];
  const maxVal = Math.max(1, ...safeRows.map((r) => Number(r.value) || 0));
  const gap = 22;
  const barW = Math.max(24, (chartW - gap * (safeRows.length - 1)) / safeRows.length);

  const bg = dark ? '#111827' : '#ffffff';
  const stroke = dark ? '#1f2937' : '#e2e8f0';
  const txt = dark ? '#f8fafc' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#64748b';

  const bars = safeRows
    .map((r, i) => {
      const val = Math.max(0, Number(r.value) || 0);
      const bh = (val / maxVal) * chartH;
      const x = padL + i * (barW + gap);
      const y = padT + (chartH - bh);
      const color = i === safeRows.length - 1 ? accent : primary;
      return `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="8" fill="${color}" />
        <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 10).toFixed(1)}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="${txt}">${val}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${height - 24}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="${muted}">${String(r.label || '').slice(0, 10)}</text>
      `;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${bg}" stroke="${stroke}" stroke-width="2" />
    <text x="${padL}" y="44" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="${txt}">${String(title).replace(/[<>&]/g, '')}</text>
    <line x1="${padL}" y1="${padT + chartH}" x2="${width - padR}" y2="${padT + chartH}" stroke="${stroke}" stroke-width="2" />
    ${bars}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const CHART_PALETTE = ['#6366f1', '#ec4899', '#10b981', '#f59e0b', '#06b6d4', '#a855f7'];

export function buildDonutChartSvg({ title = 'Distribution', rows = [], dark = false }) {
  const width = 640;
  const height = 400;
  const cx = 210;
  const cy = 222;
  const r = 112;
  const strokeW = 46;
  const circ = 2 * Math.PI * r;
  const safeRows = rows.length ? rows : [
    { label: 'Direct', value: 42 },
    { label: 'Social', value: 28 },
    { label: 'Organic', value: 20 },
    { label: 'Other', value: 10 },
  ];
  const total = Math.max(1, safeRows.reduce((sum, item) => sum + Math.max(0, Number(item.value) || 0), 0));
  const bg = dark ? '#111827' : '#ffffff';
  const stroke = dark ? '#1f2937' : '#e2e8f0';
  const txt = dark ? '#f8fafc' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#64748b';

  let offset = 0;
  const arcs = safeRows
    .map((item, i) => {
      const val = Math.max(0, Number(item.value) || 0);
      const len = (val / total) * circ;
      const color = CHART_PALETTE[i % CHART_PALETTE.length];
      const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-dasharray="${len.toFixed(1)} ${circ.toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += len;
      return arc;
    })
    .join('');

  const legend = safeRows
    .map((item, i) => {
      const val = Math.max(0, Number(item.value) || 0);
      const pct = Math.round((val / total) * 100);
      const color = CHART_PALETTE[i % CHART_PALETTE.length];
      const y = 148 + i * 44;
      return `
        <rect x="386" y="${y - 12}" width="16" height="16" rx="4" fill="${color}" />
        <text x="412" y="${y + 1}" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="${txt}">${String(item.label || '').slice(0, 12)}</text>
        <text x="588" y="${y + 1}" text-anchor="end" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="700" fill="${muted}">${pct}%</text>
      `;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${bg}" stroke="${stroke}" stroke-width="2" />
    <text x="42" y="48" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="${txt}">${String(title).replace(/[<>&]/g, '')}</text>
    ${arcs}
    <text x="${cx}" y="${cy + 6}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="800" fill="${txt}">${total}</text>
    ${legend}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function buildLineChartSvg({ title = 'Trend Over Time', rows = [], primary = '#6366f1', dark = false }) {
  const width = 640;
  const height = 400;
  const padL = 52;
  const padR = 36;
  const padT = 78;
  const padB = 56;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;
  const safeRows = rows.length ? rows : [
    { label: 'Q1', value: 30 },
    { label: 'Q2', value: 58 },
    { label: 'Q3', value: 48 },
    { label: 'Q4', value: 92 },
  ];
  const maxVal = Math.max(1, ...safeRows.map((r) => Number(r.value) || 0));
  const stepX = safeRows.length > 1 ? chartW / (safeRows.length - 1) : 0;

  const bg = dark ? '#111827' : '#ffffff';
  const stroke = dark ? '#1f2937' : '#e2e8f0';
  const txt = dark ? '#f8fafc' : '#0f172a';
  const muted = dark ? '#94a3b8' : '#64748b';

  const pts = safeRows.map((r, i) => {
    const val = Math.max(0, Number(r.value) || 0);
    const x = padL + i * stepX;
    const y = padT + (chartH - (val / maxVal) * chartH);
    return { x, y, val, label: r.label };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${padT + chartH} L${pts[0].x.toFixed(1)},${padT + chartH} Z`;

  const dots = pts
    .map(
      (p) => `
      <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="6.5" fill="${primary}" stroke="${bg}" stroke-width="3" />
      <text x="${p.x.toFixed(1)}" y="${(p.y - 14).toFixed(1)}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="${txt}">${p.val}</text>
      <text x="${p.x.toFixed(1)}" y="${height - 22}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="${muted}">${String(p.label || '').slice(0, 10)}</text>
    `
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="18" fill="${bg}" stroke="${stroke}" stroke-width="2" />
    <text x="${padL}" y="44" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="${txt}">${String(title).replace(/[<>&]/g, '')}</text>
    <line x1="${padL}" y1="${padT + chartH}" x2="${width - padR}" y2="${padT + chartH}" stroke="${stroke}" stroke-width="2" />
    <path d="${areaPath}" fill="${primary}" opacity="0.16" />
    <path d="${linePath}" fill="none" stroke="${primary}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" />
    ${dots}
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
