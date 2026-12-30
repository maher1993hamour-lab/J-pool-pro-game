import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  STARTING_CREDITS,
  getGuestRemaining,
  getOrCreateAccount,
  verifySupabaseRequest,
} from './server/creditStore.ts';
import {SEO_PAGES} from './src/seo/seoCatalog.ts';
import {buildRobotsTxt, buildSitemapXml} from './src/seo/seoGenerators.ts';
import {attachCardRoomsWebSocket, registerCardRoomsRoutes} from './server/cardRoomsServer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Safe HTTP Security Headers (compatible with iframe preview and browser speech)
app.use((_req: Request, res: Response, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=(self)');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site');
  next();
});

// Strict same-origin / allowlisted CORS protection for /api/* (never wildcard '*')
const EXTRA_ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().toLowerCase())
    .filter(Boolean)
);

function isOriginAllowed(req: Request, originHeader: string): boolean {
  try {
    const parsed = new URL(originHeader);
    const normalized = parsed.origin.toLowerCase();
    if (EXTRA_ALLOWED_ORIGINS.has(normalized)) return true;
    const reqHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase();
    if (!reqHost) return false;
    return parsed.host.toLowerCase() === reqHost;
  } catch {
    return false;
  }
}

app.use('/api', (req: Request, res: Response, next) => {
  res.setHeader('Cache-Control', 'no-store');
  const origin = req.get('origin');
  if (origin) {
    if (!isOriginAllowed(req, origin)) {
      res.status(403).json({error: 'Cross-origin API request blocked.'});
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Card-Seat-Token');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// Bounded in-memory rate limiting (per IP/route bucket)
interface RateBucket {
  count: number;
  resetAt: number;
}
const rateBuckets = new Map<string, RateBucket>();

function createRateLimiter(options: {bucket: string; max: number; windowMs: number}) {
  return (req: Request, res: Response, next: () => void) => {
    const now = Date.now();
    if (rateBuckets.size > 10_000) {
      for (const [k, v] of rateBuckets) {
        if (v.resetAt <= now) rateBuckets.delete(k);
      }
    }
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const key = `${options.bucket}:${clientIp}`;
    const existing = rateBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, {count: 1, resetAt: now + options.windowMs});
      next();
      return;
    }
    if (existing.count >= options.max) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retrySec));
      const uiLang: 'en' | 'ar' = req.body?.uiLanguage === 'ar' || req.body?.language === 'ar' ? 'ar' : 'en';
      res.status(429).json({
        code: 'RATE_LIMITED',
        error:
          uiLang === 'ar'
            ? 'تم تجاوز الحد المؤقت للطلبات. يرجى الانتظار قليلاً والمحاولة مجدداً.'
            : 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

const creditsReadLimiter = createRateLimiter({bucket: 'credits_read', max: 60, windowMs: 60_000});
const creditsWriteLimiter = createRateLimiter({bucket: 'credits_write', max: 10, windowMs: 60_000});

app.use(express.json({limit: '2mb'}));

app.use((err: unknown, req: Request, res: Response, next: (e?: unknown) => void) => {
  if (err instanceof SyntaxError && 'body' in err) {
    if (req.path.startsWith('/api/')) {
      res.status(400).json({error: 'Invalid JSON request body.'});
      return;
    }
  }
  next(err);
});

app.use('/api', (req: Request, res: Response, next) => {
  if (req.path === '/health') {
    next();
    return;
  }
  if (req.path === '/credits' && req.method === 'GET') {
    creditsReadLimiter(req, res, next);
    return;
  }
  if (req.path.startsWith('/credits/')) {
    creditsWriteLimiter(req, res, next);
    return;
  }
  next();
});

// 1. Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ok: true});
});

// 1b. Authoritative Multiplayer Card Rooms API
registerCardRoomsRoutes(app);

// 2. SEO & TWA static endpoints
app.get('/sitemap.xml', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(buildSitemapXml(SEO_PAGES));
});

app.get('/robots.txt', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(buildRobotsTxt());
});

app.get('/.well-known/assetlinks.json', (_req: Request, res: Response) => {
  const filePath = path.resolve(__dirname, 'public/.well-known/assetlinks.json');
  const distPath = path.resolve(__dirname, 'dist/.well-known/assetlinks.json');
  const target = fs.existsSync(distPath) ? distPath : filePath;
  if (fs.existsSync(target)) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.sendFile(target);
  } else {
    res.status(404).json({error: 'assetlinks.json not found'});
  }
});

// 3. User Credits read endpoint (preserves accounts & balances without AI deduction)
app.get('/api/credits', async (req: Request, res: Response) => {
  const user = await verifySupabaseRequest(req);
  if (user) {
    const account = getOrCreateAccount(user);
    res.setHeader('X-Juzoor-Credits', String(account.credits));
    res.json({
      isAuthenticated: true,
      email: account.email,
      user: {
        id: account.userId,
        email: account.email,
      },
      credits: account.credits,
      startingCredits: STARTING_CREDITS,
      guestRemaining: 0,
      referralBonusClaimed: account.referralBonusClaimed,
    });
    return;
  }

  const guestRemaining = getGuestRemaining(req);
  res.setHeader('X-Juzoor-Guest-Remaining', String(guestRemaining));
  res.json({
    isAuthenticated: false,
    email: null,
    user: null,
    credits: 0,
    startingCredits: STARTING_CREDITS,
    guestRemaining,
    referralBonusClaimed: false,
  });
});

app.post('/api/credits/referral', async (req: Request, res: Response) => {
  const uiLang: 'en' | 'ar' = req.body?.uiLanguage === 'ar' ? 'ar' : 'en';
  const user = await verifySupabaseRequest(req);
  if (!user) {
    res.status(401).json({
      code: 'AUTH_REQUIRED',
      error:
        uiLang === 'ar'
          ? 'يرجى تسجيل الدخول أولاً للمطالبة بمكافأة الدعوة.'
          : 'Please sign in first to claim your referral bonus.',
    });
    return;
  }

  const account = getOrCreateAccount(user);
  res.setHeader('X-Juzoor-Credits', String(account.credits));
  res.status(503).json({
    code: 'REFERRAL_VERIFICATION_PENDING',
    credits: account.credits,
    error:
      uiLang === 'ar'
        ? 'تم إيقاف صرف مكافأة الإحالة تلقائياً مؤقتاً لحين تفعيل نظام التحقق الفعلي من الدعوات في قاعدة البيانات.'
        : 'Automatic referral bonus claims are temporarily paused until verified referral tracking is enabled.',
  });
});

// 4. Clean retirement handler for legacy AI endpoints: zero calls to external LLMs
const RETIRED_AI_ENDPOINTS = new Set([
  '/api/chat',
  '/api/summarize',
  '/api/generate-logo',
  '/api/translate',
  '/api/script',
  '/api/career-suite',
  '/api/study-quiz',
  '/api/specialized-tool',
  '/api/mindmap',
  '/api/table-csv',
  '/api/utility-run',
  '/api/dream-roadmap',
]);

app.use((req: Request, res: Response, next) => {
  if (RETIRED_AI_ENDPOINTS.has(req.path)) {
    const uiLang: 'en' | 'ar' = req.body?.uiLanguage === 'ar' || req.body?.language === 'ar' ? 'ar' : 'en';
    res.status(410).json({
      code: 'AI_RETIRED',
      error:
        uiLang === 'ar'
          ? 'تم تحويل منصة JuzoorPlay إلى منصة مجانية بالكامل تركز على الألعاب وتعليم اللغات واستوديو تحقيق الأهداف، وتمت إزالة خدمات الذكاء الاصطناعي الخارجية.'
          : 'JuzoorPlay is now a 100% free platform dedicated to games, language education, and habit tracking. External AI services have been retired.',
    });
    return;
  }
  next();
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    const setNoCacheHeaders = (res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    };
    app.use(
      express.static(distDir, {
        extensions: ['html'],
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('.html') ||
            filePath.endsWith(`${path.sep}sw.js`) ||
            filePath.endsWith(`${path.sep}registerSW.js`) ||
            filePath.endsWith(`${path.sep}manifest.json`)
          ) {
            setNoCacheHeaders(res);
          }
        },
      })
    );
    app.get('*', (req: Request, res: Response) => {
      const cleanPath = (req.path || '/').replace(/\/+$/, '').replace(/^\/+/, '');
      if (cleanPath) {
        const routeHtml = path.resolve(distDir, cleanPath, 'index.html');
        if (routeHtml.startsWith(distDir + path.sep) && fs.existsSync(routeHtml)) {
          setNoCacheHeaders(res);
          res.sendFile(routeHtml);
          return;
        }
      }
      if (fs.existsSync(indexHtml)) {
        setNoCacheHeaders(res);
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const httpServer = app.listen(PORT, '0.0.0.0', () => {
    console.log(`JuzoorPlay server listening on http://localhost:${PORT}`);
  });
  attachCardRoomsWebSocket(httpServer);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
