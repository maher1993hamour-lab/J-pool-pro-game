import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type {Request, Response} from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const STARTING_CREDITS = 20;
export const REFERRAL_BONUS_CREDITS = 20;
export const GUEST_FREE_TRIALS = 1;

const STORE_DIR = path.resolve(__dirname, '..', '.cache');
const STORE_FILE = path.join(STORE_DIR, 'juzoor-credits.json');

// Use configured HMAC secret or generate an ephemeral per-process secret (never hardcoded)
const GUEST_HMAC_SECRET =
  process.env.CREDIT_HMAC_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
if (!process.env.CREDIT_HMAC_SECRET?.trim() && process.env.NODE_ENV === 'production') {
  console.warn('[creditStore] CREDIT_HMAC_SECRET is unset; guest hashes will reset on restart.');
}

interface AccountRecord {
  userId: string;
  email: string;
  credits: number;
  referralBonusClaimed: boolean;
  createdAt: number;
  updatedAt: number;
}

interface GuestRecord {
  trialsUsed: number;
  lastSeenAt: number;
}

interface PersistedCreditStore {
  accounts: Record<string, AccountRecord>;
  guests: Record<string, GuestRecord>;
}

const store: PersistedCreditStore = {
  accounts: {},
  guests: {},
};

let saveTimer: NodeJS.Timeout | null = null;

function loadStore(): void {
  try {
    if (!fs.existsSync(STORE_FILE)) return;
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedCreditStore>;
    if (parsed.accounts && typeof parsed.accounts === 'object') {
      store.accounts = parsed.accounts;
    }
    if (parsed.guests && typeof parsed.guests === 'object') {
      store.guests = parsed.guests;
    }
  } catch {
    // Start fresh if store file is missing or malformed
  }
}

function scheduleSave(): void {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(STORE_DIR, {recursive: true});
      // Bound guest entries to prevent unbounded disk growth
      const guestEntries = Object.entries(store.guests);
      if (guestEntries.length > 5000) {
        guestEntries.sort((a, b) => b[1].lastSeenAt - a[1].lastSeenAt);
        store.guests = Object.fromEntries(guestEntries.slice(0, 4000));
      }
      const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(store), 'utf8');
      fs.renameSync(tmpFile, STORE_FILE);
    } catch {
      // Non-fatal; continue serving from memory
    }
  }, 500);
  saveTimer.unref?.();
}

loadStore();

export interface VerifiedSupabaseUser {
  id: string;
  email: string;
}

function getSupabaseServerConfig(): {url: string; anonKey: string} | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'supabase.co' || host === 'www.supabase.co') return null;
    return {url, anonKey};
  } catch {
    return null;
  }
}

// Short-lived token verification cache (60s) to avoid calling Supabase /auth/v1/user on every click
const tokenCache = new Map<string, {user: VerifiedSupabaseUser; expiresAt: number}>();

export async function verifySupabaseRequest(req: Request): Promise<VerifiedSupabaseUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.length < 20) return null;

  const config = getSupabaseServerConfig();
  if (!config) return null; // Fail closed when Supabase URL is not properly configured

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const cached = tokenCache.get(tokenHash);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.user;
  }

  try {
    const response = await fetch(`${config.url}/auth/v1/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: config.anonKey,
      },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {id?: string; email?: string};
    if (!data?.id || typeof data.id !== 'string') return null;

    const user: VerifiedSupabaseUser = {
      id: data.id,
      email: typeof data.email === 'string' ? data.email : '',
    };
    tokenCache.set(tokenHash, {user, expiresAt: Date.now() + 60_000});
    if (tokenCache.size > 1000) {
      const oldest = tokenCache.keys().next().value;
      if (oldest) tokenCache.delete(oldest);
    }
    return user;
  } catch {
    return null;
  }
}

function getGuestFingerprint(req: Request): string {
  const rawIp = (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
  const ua = typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'].slice(0, 120) : '';
  return crypto.createHmac('sha256', GUEST_HMAC_SECRET).update(`${rawIp}|${ua}`).digest('hex');
}

export function getOrCreateAccount(user: VerifiedSupabaseUser): AccountRecord {
  let account = store.accounts[user.id];
  if (!account) {
    const now = Date.now();
    account = {
      userId: user.id,
      email: user.email,
      credits: STARTING_CREDITS,
      referralBonusClaimed: false,
      createdAt: now,
      updatedAt: now,
    };
    store.accounts[user.id] = account;
    scheduleSave();
  } else if (user.email && account.email !== user.email) {
    account.email = user.email;
    account.updatedAt = Date.now();
    scheduleSave();
  }
  return account;
}

export function getGuestRemaining(req: Request): number {
  const fp = getGuestFingerprint(req);
  const record = store.guests[fp];
  const used = record?.trialsUsed ?? 0;
  return Math.max(0, GUEST_FREE_TRIALS - used);
}

export interface AccessGrant {
  isAuthenticated: boolean;
  user: VerifiedSupabaseUser | null;
  remainingCredits: number;
  guestRemaining: number;
  commit: () => void;
}

/**
 * Authorize an AI generation call:
 * - Signed-in users draw from their server-side 20-credit ledger (cannot be reset by clearing browser storage).
 * - Guests may try 1 starter template / generation for free; further calls return 401 AUTH_REQUIRED.
 */
export async function authorizeAiUsage(
  req: Request,
  res: Response,
  cost: number,
  uiLang: 'en' | 'ar'
): Promise<AccessGrant | null> {
  const user = await verifySupabaseRequest(req);

  if (user) {
    const account = getOrCreateAccount(user);
    if (account.credits < cost) {
      res.setHeader('X-Juzoor-Credits', String(account.credits));
      res.status(402).json({
        code: 'INSUFFICIENT_CREDITS',
        error:
          uiLang === 'ar'
            ? `تحتاج إلى ${cost} رصيد لاستخدام هذه الأداة. رصيدك الحالي: ${account.credits}.`
            : `This tool requires ${cost} credit${cost > 1 ? 's' : ''}. Your current balance is ${account.credits}.`,
      });
      return null;
    }

    let committed = false;
    return {
      isAuthenticated: true,
      user,
      remainingCredits: account.credits,
      guestRemaining: 0,
      commit: () => {
        if (committed) return;
        committed = true;
        account.credits = Math.max(0, account.credits - cost);
        account.updatedAt = Date.now();
        scheduleSave();
        if (!res.headersSent) {
          res.setHeader('X-Juzoor-Credits', String(account.credits));
        }
      },
    };
  }

  // Guest check: strictly 1 free trial tracked server-side
  const fp = getGuestFingerprint(req);
  const existing = store.guests[fp];
  const remaining = Math.max(0, GUEST_FREE_TRIALS - (existing?.trialsUsed ?? 0));

  if (remaining <= 0) {
    res.setHeader('X-Juzoor-Guest-Remaining', '0');
    res.status(401).json({
      code: 'AUTH_REQUIRED',
      error:
        uiLang === 'ar'
          ? 'لقد استخدمت تجربتك المجانية كزائر. أنشئ حساباً مجانياً لفتح 20 رصيداً فورياً.'
          : 'You have used your 1 free guest trial. Create a free account to unlock 20 credits.',
    });
    return null;
  }

  let committed = false;
  return {
    isAuthenticated: false,
    user: null,
    remainingCredits: 0,
    guestRemaining: remaining,
    commit: () => {
      if (committed) return;
      committed = true;
      store.guests[fp] = {
        trialsUsed: (store.guests[fp]?.trialsUsed ?? 0) + 1,
        lastSeenAt: Date.now(),
      };
      scheduleSave();
      if (!res.headersSent) {
        res.setHeader('X-Juzoor-Guest-Remaining', '0');
      }
    },
  };
}

export function claimReferralBonus(user: VerifiedSupabaseUser): {
  claimed: boolean;
  credits: number;
  alreadyClaimed: boolean;
} {
  const account = getOrCreateAccount(user);
  if (account.referralBonusClaimed) {
    return {claimed: false, credits: account.credits, alreadyClaimed: true};
  }
  account.referralBonusClaimed = true;
  account.credits += REFERRAL_BONUS_CREDITS;
  account.updatedAt = Date.now();
  scheduleSave();
  return {claimed: true, credits: account.credits, alreadyClaimed: false};
}
