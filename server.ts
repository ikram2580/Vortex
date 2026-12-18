import express from 'express';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const WINGO_API_URL = 'https://draw.ar-lottery01.com/WinGo/WinGo_1M/GetHistoryIssuePage.json?ts';
const ARCHIVE_FILE = '/tmp/vortex_wingo_archive.json';
const MAX_ARCHIVE_DRAWS = 200;

interface RawLotteryItem {
    issueNumber: string;
    number: string;
    colour?: string;
    color?: string;
    premium?: string;
    sum?: number;
}

const VALID_POOLS: Record<string, number[]> = {
    BIG: [5, 6, 7, 8, 9],
    SMALL: [0, 1, 2, 3, 4],
    RED: [2, 4, 6, 8, 0],
    GREEN: [1, 3, 7, 9, 5]
};

interface PredictRequestBody {
    draws?: Array<{ issueNumber: string; number: string }>;
    quantSignal?: string;
    quantConfidence?: number;
    quantNumbers?: [number, number];
    isRecovery?: boolean;
    consecutiveLosses?: number;
    winStreak?: number;
    recentOutcomes?: Array<{ prediction: string; actual: string; resultStatus: string }>;
    topMatrix?: Array<{ num: number; score: number; gap: number; freq: number; color: string }>;
}

let drawArchive: RawLotteryItem[] = [];

async function loadArchiveFromDisk(): Promise<void> {
    try {
        const raw = await fs.readFile(ARCHIVE_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            drawArchive = parsed.slice(0, MAX_ARCHIVE_DRAWS);
        }
    } catch {
        // Archive file may not exist yet
    }
}

async function saveArchiveToDisk(items: RawLotteryItem[]): Promise<void> {
    try {
        await fs.writeFile(ARCHIVE_FILE, JSON.stringify(items.slice(0, MAX_ARCHIVE_DRAWS)), 'utf8');
    } catch {
        // Non-fatal cache write failure
    }
}

function mergeDraws(incoming: RawLotteryItem[], existing: RawLotteryItem[]): RawLotteryItem[] {
    const map = new Map<string, RawLotteryItem>();
    for (const item of existing) {
        if (item?.issueNumber) map.set(item.issueNumber, item);
    }
    for (const item of incoming) {
        if (item?.issueNumber) map.set(item.issueNumber, item);
    }
    return Array.from(map.values())
        .sort((a, b) => (b.issueNumber > a.issueNumber ? 1 : b.issueNumber < a.issueNumber ? -1 : 0))
        .slice(0, MAX_ARCHIVE_DRAWS);
}

async function startServer() {
    await loadArchiveFromDisk();

    const app = express();
    app.use(express.json({ limit: '256kb' }));

    // Proxy live WinGo draw history + maintain a rolling 200-draw archive for deep pattern matching
    app.get('/api/wingo/history', async (_req, res) => {
        try {
            const upstream = await fetch(`${WINGO_API_URL}${Date.now()}`, {
                headers: { Accept: 'application/json' },
                signal: AbortSignal.timeout(8000)
            });

            if (!upstream.ok) {
                if (drawArchive.length > 0) {
                    res.json({ code: 0, msg: 'Cached', data: { list: drawArchive } });
                    return;
                }
                res.status(upstream.status).json({ error: `Upstream WinGo API returned ${upstream.status}` });
                return;
            }

            const data = (await upstream.json()) as { data?: { list?: RawLotteryItem[] } };
            const freshList = Array.isArray(data?.data?.list) ? data.data.list : [];

            if (freshList.length > 0) {
                drawArchive = mergeDraws(freshList, drawArchive);
                void saveArchiveToDisk(drawArchive);
                res.json({
                    ...data,
                    data: {
                        ...(data.data || {}),
                        list: drawArchive
                    }
                });
                return;
            }

            if (drawArchive.length > 0) {
                res.json({ code: 0, msg: 'Cached', data: { list: drawArchive } });
                return;
            }

            res.json(data);
        } catch (err) {
            if (drawArchive.length > 0) {
                res.json({ code: 0, msg: 'Cached', data: { list: drawArchive } });
                return;
            }
            const message = err instanceof Error ? err.message : 'Failed to reach WinGo feed';
            res.status(502).json({ error: message });
        }
    });

    // Server-side Gemini AI Signal & Dual-Number Fusion Endpoint
    app.post('/api/ai/predict', async (req, res) => {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            res.status(503).json({
                error: 'Gemini API key is not configured. Check Settings > Secrets.'
            });
            return;
        }

        const body = (req.body || {}) as PredictRequestBody;
        const draws = Array.isArray(body.draws) ? body.draws.slice(0, 60) : [];
        if (draws.length < 6) {
            res.status(400).json({ error: 'At least 6 recent draws are required for AI analysis.' });
            return;
        }

        const consecutiveLosses = Number(body.consecutiveLosses) || 0;
        const quantSignal = body.quantSignal || 'BIG';

        try {
            const ai = new GoogleGenAI({
                apiKey,
                httpOptions: {
                    headers: {
                        'User-Agent': 'aistudio-build'
                    }
                }
            });

            const sequenceSummary = draws
                .map((d) => {
                    const n = parseInt(d.number, 10);
                    const sz = n >= 5 ? 'B' : 'S';
                    const cl = n === 0 || n === 5 ? 'V' : n % 2 === 0 ? 'R' : 'G';
                    return `${d.number}(${sz}${cl})`;
                })
                .join(' ');

            const matrixSummary = (body.topMatrix || [])
                .slice(0, 10)
                .map((m) => `#${m.num}:${m.score}%(G${m.gap},F${m.freq})`)
                .join(' ');

            const outcomesSummary = (body.recentOutcomes || [])
                .slice(0, 6)
                .map((o) => `${o.prediction}->${o.actual}(${o.resultStatus})`)
                .join(' | ');

            const prompt = [
                'Analyze this WinGo 1-minute sequence (NEWEST draw FIRST -> older draws):',
                `Sequence: ${sequenceSummary}`,
                `0-9 Markov+Gap Matrix: ${matrixSummary}`,
                `Quant Pattern Engine: ${quantSignal} (${body.quantConfidence || 58}%) | Numbers: ${(body.quantNumbers || [6, 8]).join(', ')}`,
                `Recent Signal Outcomes: ${outcomesSummary || 'None yet'}`,
                `State: ConsecutiveLosses=${consecutiveLosses} | WinStreak=${body.winStreak || 0} | Recovery=${body.isRecovery ? 'YES' : 'NO'}`,
                '',
                'Strict Loss-Protection Rules:',
                '1. Identify the exact live table regime: Dragon Streak (AAAA), 1-1 ZigZag (ABAB), 2-2 Double Pair (AABB), 3-1/2-1 Cycle (AAAB), or 3-3 Block (AAABBB).',
                '2. NEVER force a trade on a 50/50 choppy board or repeat a losing bias from Recent Signal Outcomes.',
                '3. If Quant Pattern Engine already selected "SKIP" OR ConsecutiveLosses >= 1 without >= 74% clear confluence, output "SKIP" to protect win rate.',
                '4. Otherwise pick ONE single highest-confidence direction (BIG, SMALL, RED, GREEN) and TWO distinct digits strictly inside that pool.',
                '5. Give a concise 1-sentence Bengali pattern reasoning.'
            ].join('\n');

            const response = await ai.models.generateContent({
                model: 'gemini-4-hydrogen',
                contents: prompt,
                config: {
                    systemInstruction:
                        'You are Vortex AI, a strict capital-protecting WinGo pattern analyst. Preserving win rate with SKIP on choppy or noisy rounds is mandatory. Output strict JSON.',
                    thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
                    responseMimeType: 'application/json',
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            signal: {
                                type: Type.STRING,
                                enum: ['BIG', 'SMALL', 'RED', 'GREEN', 'SKIP'],
                                description: 'Single best direction or SKIP.'
                            },
                            targetNumbers: {
                                type: Type.ARRAY,
                                items: { type: Type.INTEGER },
                                description: 'Two distinct integers strictly matching the selected signal.'
                            },
                            confidence: {
                                type: Type.INTEGER,
                                description: 'Honest confidence percentage from 55 to 96.'
                            },
                            reasoning: {
                                type: Type.STRING,
                                description: 'Concise 1-sentence Bengali pattern reasoning.'
                            }
                        },
                        required: ['signal', 'targetNumbers', 'confidence', 'reasoning']
                    }
                }
            });

            const rawText = (response.text || '{}').trim();
            const parsed = JSON.parse(rawText) as {
                signal?: string;
                targetNumbers?: number[];
                confidence?: number;
                reasoning?: string;
            };

            const validSignals = ['BIG', 'SMALL', 'RED', 'GREEN', 'SKIP'];
            let signal = validSignals.includes(String(parsed.signal))
                ? (String(parsed.signal) as 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP')
                : (quantSignal as 'BIG' | 'SMALL' | 'RED' | 'GREEN' | 'SKIP');

            let confidence = Math.min(96, Math.max(55, Math.round(Number(parsed.confidence) || 68)));

            // Hard loss-shield: never let AI override a Quant SKIP unless extreme certainty at 0 losses
            if (quantSignal === 'SKIP' && signal !== 'SKIP' && (consecutiveLosses >= 1 || confidence < 82)) {
                signal = 'SKIP';
            }
            if (consecutiveLosses >= 2 && signal !== 'SKIP' && confidence < 74) {
                signal = 'SKIP';
            }

            const pool = VALID_POOLS[signal] || [5, 6, 7, 8, 9];
            const matrixOrder = (body.topMatrix || [])
                .filter((m) => pool.includes(m.num))
                .sort((a, b) => b.score - a.score)
                .map((m) => m.num);
            const fallbackPool = matrixOrder.length >= 2 ? matrixOrder : pool;

            const filteredTargets = (Array.isArray(parsed.targetNumbers) ? parsed.targetNumbers : [])
                .map((n) => Number(n))
                .filter((n) => Number.isInteger(n) && pool.includes(n));

            const uniqueTargets: number[] = [];
            for (const n of filteredTargets) {
                if (!uniqueTargets.includes(n)) uniqueTargets.push(n);
            }
            for (const f of fallbackPool) {
                if (uniqueTargets.length < 2 && !uniqueTargets.includes(f)) {
                    uniqueTargets.push(f);
                }
            }

            res.json({
                signal,
                targetNumbers: [uniqueTargets[0], uniqueTargets[1]] as [number, number],
                confidence,
                reasoning: parsed.reasoning || 'প্যাটার্ন, নাম্বার ও ট্রেন্ড কনফ্লুয়েন্স বিশ্লেষণ সম্পন্ন।',
                model: 'gemini-4-hydrogen'
            });
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Gemini prediction request failed';
            res.status(502).json({ error: message });
        }
    });

    const distDir = path.resolve(__dirname, 'dist');
    const hasDistBuild = fsSync.existsSync(path.join(distDir, 'index.html'));
    const isExplicitDev =
        process.argv.includes('--dev') || process.env.npm_lifecycle_event === 'dev';

    if (process.env.NODE_ENV !== 'production' && (isExplicitDev || !hasDistBuild)) {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
            server: { middlewareMode: true, hmr: false, ws: false },
            appType: 'spa'
        });
        app.use(vite.middlewares);
    } else {
        app.use(express.static(distDir));
        app.get('/{*splat}', (_req, res) => {
            res.sendFile(path.join(distDir, 'index.html'));
        });
    }

    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Vortex Predictor server running on http://0.0.0.0:${PORT}`);
    });
}

startServer().catch((err) => {
    console.error('Server failed to start:', err);
    process.exit(1);
});
