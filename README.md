# Vortex Predictor

WinGo 1M Signal Analysis, Live Market Telemetry, Dual-Number Sniper Matrix & PWA System.

## 1. Local / ZIP Download Setup

1. Install **Node.js 20+** (Node 22 recommended).
2. Extract the downloaded ZIP and open a terminal inside the project folder.
3. Install packages and start:

```bash
npm install
npm run dev
```

Or run a production build locally:

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3000` (Default Access Key: `1122`).

*(Optional)* For server-side Gemini AI Signal Fusion, create a `.env` file from `.env.example` and add `GEMINI_API_KEY=your_key_here`. Without an API key (or on static hosts), the built-in 6-Strategy Bayesian + N-Gram + Dual-Number Quant Engine automatically runs 100% locally.

## 2. GitHub Pages Deployment

If you publish this repository to GitHub:
1. Push all files (including `.github/workflows/deploy.yml`) to `main` or `master`.
2. Go to **Repository Settings → Pages → Source** and choose **GitHub Actions**.
3. GitHub Actions automatically builds `dist/` and deploys all live features (live WinGo feed sync, charts, history ledger, embedded browser, and PWA install).

## 3. Full-Stack Hosting (Render / Railway / VPS)

- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Environment Variables:** `GEMINI_API_KEY` (optional)
