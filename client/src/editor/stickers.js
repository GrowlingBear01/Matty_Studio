// Built-in searchable vector icons & stickers library (pure SVG data URIs).
// Scales sharply on Konva canvas and exports cleanly to PNG, JPEG, WebP, PDF, and PPTX.

const svgDataUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const rawAssets = [
  {
    id: 'arrow-right',
    name: 'Arrow Right',
    tags: 'arrow next direction right',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M16 60h80M66 30l30 30-30 30" fill="none" stroke="#6366f1" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'check-badge',
    name: 'Check Badge',
    tags: 'check verified tick success ok',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="#10b981"/><path d="M36 62l16 16 32-34" fill="none" stroke="#ffffff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'sparkle',
    name: 'Sparkle',
    tags: 'sparkle magic ai star shine',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 8l12 38 38 14-38 14-12 38-12-38L10 60l38-14z" fill="#f59e0b"/></svg>`,
  },
  {
    id: 'heart',
    name: 'Heart',
    tags: 'heart love like favorite',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 102C60 102 14 73 14 40c0-15 11-26 26-26 9 0 16 5 20 12 4-7 11-12 20-12 15 0 26 11 26 26 0 33-46 62-46 62z" fill="#ec4899"/></svg>`,
  },
  {
    id: 'bolt',
    name: 'Lightning',
    tags: 'lightning bolt energy fast power zap',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><polygon points="68,8 22,68 58,68 48,112 98,50 62,50" fill="#facc15" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'trophy',
    name: 'Award',
    tags: 'award trophy ribbon win medal',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="48" r="34" fill="#6366f1"/><path d="M42 74l-8 38 26-14 26 14-8-38" fill="#4f46e5"/><polygon points="60,26 66,40 82,41 70,51 74,66 60,58 46,66 50,51 38,41 54,40" fill="#facc15"/></svg>`,
  },
  {
    id: 'location',
    name: 'Pin',
    tags: 'location map pin place marker',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 12c-22 0-38 17-38 38 0 28 38 60 38 60s38-32 38-60c0-21-16-38-38-38z" fill="#f43f5e"/><circle cx="60" cy="48" r="15" fill="#ffffff"/></svg>`,
  },
  {
    id: 'rocket',
    name: 'Rocket',
    tags: 'rocket launch startup growth ship',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 12c22 14 30 38 28 66L60 92 32 78c-2-28 6-52 28-66z" fill="#6366f1"/><circle cx="60" cy="48" r="11" fill="#e0e7ff"/><path d="M32 66L16 86l18 2zM88 66l16 20-18 2z" fill="#ec4899"/><path d="M48 92c4 10 12 18 12 18s8-8 12-18z" fill="#f59e0b"/></svg>`,
  },
  {
    id: 'chart-up',
    name: 'Growth Chart',
    tags: 'chart graph growth analytics business',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="16" y="70" width="18" height="34" rx="4" fill="#94a3b8"/><rect x="51" y="48" width="18" height="56" rx="4" fill="#6366f1"/><rect x="86" y="22" width="18" height="82" rx="4" fill="#10b981"/></svg>`,
  },
  {
    id: 'speech',
    name: 'Speech Bubble',
    tags: 'chat speech bubble quote comment',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="12" y="18" width="96" height="68" rx="18" fill="#0f172a"/><polygon points="34,86 30,108 56,86" fill="#0f172a"/><circle cx="40" cy="52" r="6" fill="#ffffff"/><circle cx="60" cy="52" r="6" fill="#ffffff"/><circle cx="80" cy="52" r="6" fill="#ffffff"/></svg>`,
  },
  {
    id: 'target',
    name: 'Target',
    tags: 'target goal bullseye focus aim',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="48" fill="#f43f5e"/><circle cx="60" cy="60" r="32" fill="#ffffff"/><circle cx="60" cy="60" r="16" fill="#f43f5e"/></svg>`,
  },
  {
    id: 'crown',
    name: 'Crown',
    tags: 'crown king queen pro vip premium',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><polygon points="14,88 22,34 46,56 60,24 74,56 98,34 106,88" fill="#facc15" stroke="#ca8a04" stroke-width="4" stroke-linejoin="round"/><rect x="14" y="88" width="92" height="12" rx="4" fill="#eab308"/></svg>`,
  },
  {
    id: 'new-sticker',
    name: 'NEW Badge',
    tags: 'new sticker label tag promo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 70"><rect x="4" y="4" width="132" height="62" rx="31" fill="#ff5500"/><text x="70" y="46" font-family="Arial, sans-serif" font-weight="900" font-size="30" fill="#ffffff" text-anchor="middle" letter-spacing="3">NEW</text></svg>`,
  },
  {
    id: 'hot-sticker',
    name: 'HOT Badge',
    tags: 'hot trending fire sticker promo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 70"><rect x="4" y="4" width="132" height="62" rx="31" fill="#0f172a" stroke="#facc15" stroke-width="5"/><text x="70" y="46" font-family="Arial, sans-serif" font-weight="900" font-size="30" fill="#facc15" text-anchor="middle" letter-spacing="3">HOT</text></svg>`,
  },
  {
    id: 'dot-grid',
    name: 'Dot Pattern',
    tags: 'dots pattern grid decor background',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g fill="#6366f1" opacity="0.65"><circle cx="20" cy="20" r="6"/><circle cx="60" cy="20" r="6"/><circle cx="100" cy="20" r="6"/><circle cx="20" cy="60" r="6"/><circle cx="60" cy="60" r="6"/><circle cx="100" cy="60" r="6"/><circle cx="20" cy="100" r="6"/><circle cx="60" cy="100" r="6"/><circle cx="100" cy="100" r="6"/></g></svg>`,
  },
  {
    id: 'smile',
    name: 'Smile',
    tags: 'smile happy face emoji sticker',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" fill="#fde047" stroke="#0f172a" stroke-width="5"/><circle cx="42" cy="48" r="6" fill="#0f172a"/><circle cx="78" cy="48" r="6" fill="#0f172a"/><path d="M36 72c6 14 42 14 48 0" fill="none" stroke="#0f172a" stroke-width="6" stroke-linecap="round"/></svg>`,
  },
];

export const stickerAssets = rawAssets.map((a) => ({
  ...a,
  src: svgDataUrl(a.svg),
}));
