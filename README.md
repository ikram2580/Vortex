# Vortex Predictor

WinGo 1M Signal Analysis, Live Market Telemetry, Dual-Number Sniper Matrix & PWA System.

## 1. Easiest Plain HTML Deploy (GitHub Pages `/docs` or Static Hosting)

A ready-to-use, single-file standalone HTML build is included inside the **`docs/`** folder (`docs/index.html` + icons):
1. On **GitHub Pages**: Push to GitHub, open **Settings → Pages**, select **Deploy from a branch → `main` → `/docs`** and Save. No build step needed.
2. On **Any Web Host / Netlify Drop / ZIP**: Simply upload the `docs/` folder (or `docs/index.html` alone) and open it in Chrome/Safari. Default Access Key: **`1122`**.

To regenerate the standalone `docs/index.html` after editing source files:
```bash
npm run build:html
```

## 2. Local Node / Full-Stack Setup (with Optional Gemini AI Fusion)

```bash
npm install
npm run dev
```

Or run the production server locally:

```bash
npm install
npm run build
npm start
```

Create a `.env` file from `.env.example` with `GEMINI_API_KEY=your_key_here` if you want server-side Gemini AI refinement. Without an API key or backend server, the built-in 6-Strategy Bayesian + N-Gram + Dual-Number Quant Engine runs 100% locally in the browser.
