import axios from '@/core/services/axios';

// Super-admin fund locks (server: adminRoutes/lockfunds.js).
// The locked amount stays in the user's balance (the app still shows it) but
// can't be withdrawn, transferred, swapped or spent on bills until releaseAt.

const BASE_URL = import.meta.env.VITE_BASE_URL;

export const LOCK_CURRENCIES = ['NGNZ', 'BTC', 'ETH', 'SOL', 'USDT', 'USDC', 'BNB', 'MATIC', 'TRX', 'BCH'] as const;
export const LOCK_DURATIONS = [3, 6, 9, 12] as const;

export interface FundLock {
  _id: string;
  currency: string;
  amount: number;
  durationMonths: number;
  lockedAt: string;
  releaseAt: string;
  reason: string | null;
  status: 'active' | 'released' | 'released_early';
  releasedAt: string | null;
  releaseReason: string | null;
  lockedBy?: { email?: string; name?: string };
  releasedBy?: { email?: string | null; name?: string | null };
}

export interface LockBalance {
  currency: string;
  balance: number;
  pending: number;
  locked: number;
  spendable: number;
}

export interface LockSummary {
  user: { _id: string; email: string; username?: string; name?: string | null };
  balances: LockBalance[];
  activeLocks: FundLock[];
  history: FundLock[];
  durations: number[];
}

function headers(twoFAToken?: string) {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    Authorization: token ? `Bearer ${token}` : undefined,
    ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
  };
}

export async function getLockSummary(params: { userId?: string; email?: string }): Promise<LockSummary> {
  const res = await axios.get(`${BASE_URL}/lockfunds/user`, { params, headers: headers() });
  return res.data.data as LockSummary;
}

export interface LocksSummary {
  usersWithLocks: number;
  activeLocks: number;
  nextReleaseAt: string | null;
  byCoin: { currency: string; amount: number; locks: number; users: number }[];
  users: {
    userId: string;
    email: string;
    username: string | null;
    nextReleaseAt: string | null;
    locks: {
      _id: string;
      currency: string;
      amount: number;
      durationMonths: number;
      lockedAt: string;
      releaseAt: string;
      lockedBy: string | null;
    }[];
  }[];
}

// Platform-wide summary of active locks (super admins only).
export async function getLocksSummary(): Promise<LocksSummary> {
  const res = await axios.get(`${BASE_URL}/lockfunds/summary`, { headers: headers() });
  return res.data.data as LocksSummary;
}

export async function lockFunds(
  body: { userId: string; currency: string; amount: number; months: number; reason?: string },
  twoFAToken: string
): Promise<LockSummary> {
  const res = await axios.post(`${BASE_URL}/lockfunds/lock`, body, { headers: headers(twoFAToken) });
  return res.data.data as LockSummary;
}

export async function releaseLock(lockId: string, reason: string, twoFAToken: string): Promise<LockSummary> {
  const res = await axios.post(`${BASE_URL}/lockfunds/release/${lockId}`, { reason }, { headers: headers(twoFAToken) });
  return res.data.data as LockSummary;
}

// ── Silent freezes (server: services/fundFreezeService.js) ──────────────────
// Holds back up to a naira amount of the user's money, from their balances now
// and then from each deposit, until it's reached. The user is never told.

export interface FreezePiece {
  currency: string;
  amount: number;
  ngnValue: number;
  ngnPerUnit: number;
  source: 'BALANCE' | 'DEPOSIT';
  reference: string | null;
  at: string;
}

export interface FundFreeze {
  _id: string;
  targetNgn: number;
  frozenNgn: number;
  status: 'ACTIVE' | 'FILLED' | 'LIFTED';
  reason: string | null;
  pieces: FreezePiece[];
  setBy?: { email?: string | null; name?: string | null };
  createdAt: string;
  liftedAt: string | null;
  liftReason: string | null;
  liftedBy?: { email?: string | null; name?: string | null };
}

export interface FreezeSummary {
  user: { _id: string; email: string; username?: string; name?: string | null };
  frozen: { currency: string; amount: number }[];
  open: FundFreeze | null;
  history: FundFreeze[];
}

export async function getFreeze(params: { userId?: string; email?: string }): Promise<FreezeSummary> {
  const res = await axios.get(`${BASE_URL}/lockfunds/freeze`, { params, headers: headers() });
  return res.data.data as FreezeSummary;
}

export async function setFreeze(body: { userId: string; targetNgn: number; reason?: string }, twoFAToken: string): Promise<FreezeSummary> {
  const res = await axios.post(`${BASE_URL}/lockfunds/freeze`, body, { headers: headers(twoFAToken) });
  return res.data.data as FreezeSummary;
}

export async function liftFreeze(freezeId: string, reason: string, twoFAToken: string): Promise<FreezeSummary> {
  const res = await axios.post(`${BASE_URL}/lockfunds/freeze/${freezeId}/lift`, { reason }, { headers: headers(twoFAToken) });
  return res.data.data as FreezeSummary;
}
