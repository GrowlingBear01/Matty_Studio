<div align="center">

# Matty — Creative Design & Presentation Studio

A fast, full-stack browser design studio and multi-slide presentation editor built with **React, Vite, Konva.js, Node.js, Express, and MongoDB**.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-6366f1?style=for-the-badge&logo=vercel&logoColor=white)](https://matty-design-tool-eight.vercel.app)
[![Backend API](https://img.shields.io/badge/API-Render-10b981?style=for-the-badge&logo=render&logoColor=white)](https://matty-backend-jp8t.onrender.com/api/health)
[![License](https://img.shields.io/badge/License-Apache_2.0-64748b?style=for-the-badge)](./LICENSE)

</div>

---

## Highlights

- **Dual-Theme Studio UI** — Seamless **Dark Studio** and **Light Minimal** modes with instant persistence (`localStorage` + `prefers-color-scheme`), custom typography (`Inter`, `Plus Jakarta Sans`, `JetBrains Mono`), and toast notifications.
- **Full Graphic Editor (Konva.js)** — Rich multi-object canvas with drag, resize, rotation, aspect-ratio lock, arrow-key nudging, right-click context menu, copy/paste clipboard, undo/redo history, and smart snap-to-center guidelines.
- **Multi-Slide Presentations (`.pptx`)** — Slide filmstrip with drag-and-drop reordering, duplicate/delete, per-slide **Speaker Notes**, full-screen **Present Mode** (auto-play + notes overlay), and **true editable PowerPoint (`.pptx`) export** via `pptxgenjs`.
- **18 Curated Templates + 2 Full PPT Decks** — Ready-to-use layouts across *Social, YouTube, Posters, Marketing, Quotes, Events, Cards, Presentations*, and multi-slide *Startup Pitch Deck* / *Quarterly Business Review* decks with live SVG previews.
- **Pro Studio Tools** — Collapsible **Layers** drawer (visibility, lock, double-click rename), toggleable **Pixel Grid**, **Rulers**, **Snap-to-Grid**, **Command Palette (`Ctrl+K`)**, **Magic Resize**, and **Version Snapshots**.
- **Built-in Creative Widgets** — Freehand **Draw / Brush** tool, searchable **Icons & Stickers**, **QR Code generator**, **Bar / Donut / Line charts**, **Brand Kit** one-click theme palettes, and **Google Fonts**.
- **Image Effects & Masking** — Cloudinary uploads, drag-and-drop onto canvas, native Konva filters (*Brightness, Contrast, Blur, Grayscale, Flip H/V*), and vector crop masks (*Rounded, Circle, Triangle, Star*).
- **Flexible Exports & Sharing** — Export as **Editable `.pptx`**, **Multi-page PDF**, **ZIP of PNGs**, **Vector SVG**, or **PNG / JPEG / WebP** (1×–3× scale, transparency, quality control). Share read-only links (`?view=<id>`) with anyone.
- **Reliable Cloud Architecture** — JWT auth, full CRUD (`GET/POST/PUT/DELETE`), auto-save every 12s, animated cold-start wake-up banner, `/api/health` DB ping, and a weekly GitHub Actions keep-alive workflow.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 7, Konva.js, `react-konva`, `use-image`, Axios, `react-icons` |
| **Exports & Assets** | `pptxgenjs` (editable PPTX), `jspdf` (PDF), `jszip` (ZIP), `qrcode`, custom SVG exporter |
| **Backend** | Node.js, Express 4, Mongoose, JWT, `bcryptjs`, Multer, Streamifier |
| **Storage & Media** | MongoDB Atlas, Cloudinary |
| **Hosting & Ops** | Vercel (frontend), Render (API), GitHub Actions (weekly MongoDB keep-alive), Docker |

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl / Cmd + K` | Open Command Palette |
| `Ctrl / Cmd + S` | Save design / deck |
| `Ctrl / Cmd + Z` | Undo |
| `Ctrl / Cmd + Shift + Z` / `Y` | Redo |
| `Ctrl / Cmd + C` / `V` | Copy / Paste selected layer |
| `Ctrl / Cmd + D` | Duplicate selected layer |
| `Shift + Click` | Multi-select layers |
| `Arrow Keys` / `Shift + Arrow` | Nudge layer (`1px` / `10px`) |
| `Delete` / `Backspace` | Delete selected layer(s) |
| `Double-click` text | Edit text directly on canvas |
| `Right-click` | Open context menu |
| `Esc` | Close modal / deselect |

---

## Project Structure

```text
matty-design-tool/
├── .github/workflows/
│   └── keep-alive.yml          # Weekly ping to /api/health so MongoDB Atlas M0 stays active
├── client/                     # React + Vite frontend
│   ├── index.html              # Google Fonts & zero-flash theme script
│   └── src/
│       ├── components/         # BrandMark, CommandPalette, ExportModal, PresentModal, TemplatePreview, Toast
│       ├── context/            # ThemeContext (Dark / Light)
│       ├── editor/             # Editor, templates, decks, brandKits, stickers, exportPptx, exportSvg, magicResize
│       └── pages/              # Login, Register, Dashboard, SharedViewer
├── server/                     # Express + MongoDB backend
│   ├── middleware/             # JWT auth middleware
│   ├── models/                 # User & Design Mongoose schemas
│   ├── routes/                 # /api/auth routes
│   ├── .env.example            # Required environment variables template
│   └── server.js               # API server, Cloudinary upload, CRUD, and /api/health
└── docker-compose.yml          # Optional local MongoDB + server setup
```

---

## Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) v18+
- A [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (or local MongoDB / Docker)
- [Cloudinary](https://cloudinary.com/) credentials *(required only for image uploads)*

### 1. Clone the Repository
```bash
git clone https://github.com/GrowlingBear01/matty-design-tool.git
cd matty-design-tool
```

### 2. Configure Backend Environment
```bash
cp server/.env.example server/.env
```
Fill in `server/.env`:
```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_random_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
PORT=4000
```
*(Tip: generate a secure JWT secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`)*

### 3. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 4. Run Locally
```bash
# Terminal 1 — Backend (http://localhost:4000)
npm --prefix server run dev

# Terminal 2 — Frontend (http://localhost:5173)
npm --prefix client run dev
```

---

## Deployment Notes

- **Frontend (Vercel):** Static Vite build from `client/` (`npm run build` → `dist/`). Shared links use `?view=<designId>` query parameters so page refreshes never 404.
- **Backend (Render):** Runs `node server.js` from `server/`. Waits for MongoDB connection before listening on `PORT`.
- **Health & Keep-Alive:** `GET /api/health` pings MongoDB Atlas and returns `{ status: "ok", db: "connected", uptime }`. A weekly GitHub Actions workflow (`.github/workflows/keep-alive.yml`) prevents Atlas M0 inactivity pausing, while the frontend shows an animated **"Waking up server…"** banner if Render takes >4s to spin back up.

---

## License

Licensed under the [Apache License 2.0](./LICENSE).
