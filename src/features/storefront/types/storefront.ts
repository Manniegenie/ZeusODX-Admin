export type RateMode = 'ZEUS' | 'SELF' | null;
export type DeskStatus = 'active' | 'paused' | 'closed';
export type SelfRateStatus = 'NONE' | 'PENDING' | 'APPROVED' | 'REJECTED';
export type SaleStatus =
  | 'AWAITING_DEPOSIT'
  | 'AWAITING_ACCOUNT'
  | 'AWAITING_FUNDS'
  | 'SELLING'
  | 'PAYING'
  | 'PAID'
  | 'NEEDS_REVIEW'
  | 'RESOLVED';
export type ResolveOutcome = 'PAID_MANUALLY' | 'REFUNDED_CUSTOMER' | 'NO_ACTION';

export interface FeeSchedule {
  pct: number;
  minNgn: number;
  maxNgn: number;
}

export interface DeskOwner {
  id: string;
  email: string;
  username?: string;
  name: string;
  kycLevel: number;
  ngnzBalance: number;
}

export interface Desk {
  slug: string;
  businessName: string | null;
  status: DeskStatus;
  rateMode: RateMode;
  markdownNgnPerUsd: number;
  perTradeMaxNgn: number;
  dailyMaxNgn: number;
  selfRate: {
    status: SelfRateStatus;
    rates: Record<string, number | null>; // naira per coin: USDT, USDC, BTC, ETH, SOL, BNB
    payoutLimitNgn: number;
    fee: FeeSchedule;
  };
  owner: DeskOwner | null;
  stats: { sales30d?: number; volume30dNgn?: number; customers?: number };
  riskFlags: RiskFlag[];
  pausedBy: 'OWNER' | 'ADMIN' | 'SYSTEM' | null;
  closedBy: 'OWNER' | 'ADMIN' | null;
  statusNote: { reason: string; by: string; at: string } | null;
  createdAt: string;
}

export interface SelfRateChecks {
  kyc?: { ok: boolean; level: number };
  cac?: { ok: boolean; companyName?: string; companyStatus?: string; companyType?: string; error?: string };
  director?: { ok: boolean; matchedName?: string; role?: string; ownerName?: string };
  bankName?: { ok: boolean; accountName?: string };
  ranAt?: string;
}

// Business details are empty while the app's Self rate form is off: owners just apply.
export interface SelfRateApplication {
  cacNumber: string | null;
  companyType: string | null;
  businessAccount: { bankCode: string | null; bankName: string | null; accountNumber: string | null; accountName: string | null } | null;
  expectedMonthlyVolumeNgn: number | null;
  sourceOfFunds: string | null;
  submittedAt: string;
  checks?: SelfRateChecks;
}

export interface Decision {
  by: string | null;
  at: string | null;
  reason: string | null;
}

export interface DeskDetail extends Desk {
  selfRateApplication: SelfRateApplication | null;
  selfRateDecision: Decision | null;
  agreement?: { version: string | null; acceptedAt: string | null };
  /** A fixed NGNZ rate (naira per $1) used instead of ours for this desk's sales; `active` is false once it has ended. */
  specialRate: SpecialRate | null;
  /** Our normal NGNZ rate now, our normal margin below Obiex, and Obiex's rate (null when rates aren't live). */
  generalNgnPerUsd: number | null;
  generalMarginNgn: number | null;
  obiexNgnPerUsd: number | null;
  specialMaxMarginNgn: number;
  allTime: { trades: number; volumeNgn: number; feesNgn: number; earningsNgn: number };
  notes: AdminNote[];
  openAlerts: Alert[];
  recentSales: Sale[];
}

/** The desk's own margin (₦ per $1 below Obiex's live rate). `ngnPerUsdNow`: the desk's rate at it right now. */
export interface SpecialRate { marginNgn: number; reason: string; setBy: string; setAt: string; expiresAt: string | null; active: boolean; ngnPerUsdNow: number | null }

export const RISK_FLAGS = ['WATCH', 'HIGH_RISK', 'VIP', 'KYC_REVIEW', 'FRAUD_SUSPECTED'] as const;
export type RiskFlag = (typeof RISK_FLAGS)[number];
export const FLAG_LABEL: Record<RiskFlag, string> = { WATCH: 'Watch', HIGH_RISK: 'High risk', VIP: 'VIP', KYC_REVIEW: 'KYC review', FRAUD_SUSPECTED: 'Fraud suspected' };

export interface AdminNote { _id: string; text: string; by: string; at: string }

export interface DeskCustomer {
  waId: string;
  displayName: string | null;
  email?: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  lastTradeAt: string | null;
  trades: number;
  completed: number;
  volumeNgn: number;
  tags: string[];
}

export interface AuditEntry {
  _id: string;
  action: string;
  by: string;
  slug: string | null;
  target: string | null;
  reason: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export type AlertType = 'LARGE_TRADE' | 'VELOCITY' | 'LATE_PAYOUT' | 'DEPOSIT_FAILED' | 'PAYOUT_FAILED' | 'SPLIT_PAYOUT' | 'COMPLAINTS' | 'STELLA_LOOP' | 'SPECIAL_RATE_STALE';
export const ALERT_LABEL: Record<AlertType, string> = { LARGE_TRADE: 'Large trade', VELOCITY: 'Many trades quickly', LATE_PAYOUT: 'Possible double payout', DEPOSIT_FAILED: 'Deposit failed after we sold it', PAYOUT_FAILED: 'Bank sent the payout back', SPLIT_PAYOUT: 'Split to 3 or more names', COMPLAINTS: 'Many tickets or complaints', STELLA_LOOP: 'Stella stuck repeating herself', SPECIAL_RATE_STALE: 'Storefront rate too far above ours' };
export interface Alert {
  _id: string;
  id?: string;
  type: AlertType;
  desk?: string | null;
  waId: string;
  orderReference: string;
  amountNgn: number | null;
  detail: string | null;
  status: 'OPEN' | 'ACKNOWLEDGED';
  ackBy: string | null;
  ackAt: string | null;
  ackNote: string | null;
  createdAt: string;
}

export type BlockKind = 'WHATSAPP' | 'BANK_ACCOUNT';
export interface Block {
  id: string;
  kind: BlockKind;
  value: string;
  reason: string;
  active: boolean;
  by: string;
  createdAt: string;
  liftedBy: string | null;
  liftedAt: string | null;
}

export interface BlockInfo { id: string; reason: string; by: string; at: string }

export interface CustomerProfile {
  waId: string;
  blocked: BlockInfo | null;
  totals: { desks: number; trades: number; completed: number; volumeNgn: number };
  records: {
    desk: string | null;
    businessName: string | null;
    displayName: string | null;
    email?: string | null;
    firstSeenAt: string;
    lastTradeAt: string | null;
    stats: { trades: number; completed: number; volumeNgn: number };
    accounts: { bankName: string; accountNumber: string; accountName: string; lastUsedAt: string }[];
    addresses: { coin: string; network: string; address: string; memo: string | null; createdAt: string }[];
    tags: string[];
    note: string | null;
  }[];
  alerts: Alert[];
  recentSales: Sale[];
}

export interface Lookup {
  query: string;
  address: { address: string; coin: string; network: string; desk: string | null; waId: string; createdAt: string } | null;
  account: { accountNumber: string; bankName: string | null; accountName: string | null; blocked: BlockInfo | null; holders: { waId: string; desk: string | null }[] } | null;
  profiles: CustomerProfile[];
}

export interface PeriodTotals { trades: number; volumeNgn: number; feesNgn: number; earningsNgn: number; customers: number; activeDesks: number; /** What ZeusODX kept (absent before the server recorded it). */ profitNgn?: number; /** Paid sales with no recorded profit. */ unpricedTrades?: number }
export interface Overview {
  days: number;
  totals: PeriodTotals;
  previous: PeriodTotals;
  series: { day: string; trades: number; volumeNgn: number; feesNgn: number; profitNgn?: number; activeDesks: number }[];
  byCoin: { coin: string; trades: number; volumeNgn: number }[];
  byMode: { rateMode: 'ZEUS' | 'SELF'; trades: number; volumeNgn: number; feesNgn: number; earningsNgn: number; profitNgn?: number }[];
  byStatus: Partial<Record<SaleStatus, number>>;
  topDesks: { slug: string; businessName: string | null; rateMode: RateMode; status: DeskStatus; trades: number; volumeNgn: number; feesNgn: number; earningsNgn: number; profitNgn?: number }[];
  reviewRate: number;
  deposits: number;
  newDesks: number;
  newCustomers: number;
}

export const SETTING_KEYS = [
  'selfFeePct', 'selfFeeMinNgn', 'selfFeeMaxNgn', 'selfMinCoverNgn', 'maxMarkdownNgnPerUsd',
  'newDeskPerTradeMaxNgn', 'newDeskDailyMaxNgn', 'minPayoutNgn', 'transferFeeNgn', 'obiexPayoutFeeNgn', 'quoteHonourMinutes', 'earlySellMaxNgn', 'largeTradeNgn', 'velocityCount', 'velocityWindowMinutes',
] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

export interface PlatformSettings {
  killSwitch: { selling: boolean; payouts: boolean; message: string | null; by: string | null; at: string | null };
  withdrawalsDisabled: boolean; // WITHDRAWALS_DISABLED on the server holds these payouts too
  disabledPairs: string[];
  overrides: Record<SettingKey, number | null>;
  defaults: Record<SettingKey, number>;
  values: Record<SettingKey, number>;
  updatedAt: string | null;
  pairs: { code: string; coin: string; network: string; name: string }[];
}

export interface ApplicationRow extends Desk {
  application: SelfRateApplication | null;
  decision: Decision | null;
}

export interface Sale {
  reference: string;
  coin: string;
  network: string;
  status: SaleStatus;
  amount: number | null;
  ngnPerCoin: number | null;
  naira: number | null;
  payTo: string | null;
  createdAt: string | null;
  paidAt: string | null;
  desk: string | null;
  whatsapp: string;
  rateMode: 'ZEUS' | 'SELF';
  reviewReason: string | null;
  payoutUncertain?: boolean; // sent to Obiex, result unknown: check before paying again
  payoutKey?: string | null;
  resolution: { outcome: ResolveOutcome; note: string; by: string; at: string } | null;
  settlement?: { ngnPerCoin?: number; customerNgn?: number; ownerEarningNgn?: number | null; feeNgn?: number; rateAt?: string; basis?: 'LIVE' | 'QUOTE_HONOURED' | 'LOCKED_AT_DETECTION' | null; transferFeeNgn?: number | null; splitDropped?: string | null };
}

export interface SaleDetail extends Sale {
  businessName: string | null;
  address: string;
  payoutAccount?: { accountNumber: string; bankCode: string; bankName: string; accountName: string };
  /** Split payout: the extra accounts the customer asked for (the rest went to payoutAccount). */
  splits?: { accountNumber: string; bankName: string; accountName: string; amountNgn: number }[];
  /** One bank transfer per account, in order. */
  payouts?: { accountNumber: string; bankName: string; accountName: string; amountNgn: number; idempotencyKey: string; providerId: string | null; outcome: 'PAID' | 'FAILED' | 'UNKNOWN' | null; error: string | null; bankStatus: string | null; requestedAt: string | null }[];
  deposit?: { transactionId: string | null; hash: string | null; from?: string[]; amount: number | null; detectedAt?: string | null; confirmedAt: string | null };
  quote?: { ngnPerCoin: number; quotedAt: string };
  sale?: { ok: boolean | null; error: string | null; at: string | null; early?: boolean; amount?: number | null };
  payout?: { idempotencyKey: string | null; providerId: string | null; error: string | null; requestedAt: string | null };
  selfRateFunds?: { debitNgn: number | null; debitedAt: string | null; refundedAt: string | null; refundedNgn?: number | null; coinCreditedAt: string | null };
  openedByDeposit?: boolean;
  updatedAt?: string;
}

export interface Summary {
  desks: number;
  activeDesks: number;
  pendingApplications: number;
  needsReview: number;
  awaitingFunds: number;
  todaySales: number;
  todayVolumeNgn: number | null; // super admins only
  openAlerts: number;
  openTickets?: number;
  heldPayouts: number;
  killSwitch: PlatformSettings['killSwitch'];
  withdrawalsDisabled: boolean;
  disabledPairs: string[];
}

export interface Paged<T> {
  page: number;
  limit: number;
  total: number;
  items: T[];
}

export interface DeskUpdate {
  status?: DeskStatus;
  reason?: string;
  businessName?: string;
  perTradeMaxNgn?: number;
  dailyMaxNgn?: number;
  markdownNgnPerUsd?: number;
  payoutLimitNgn?: number;
  feePct?: number;
  feeMinNgn?: number;
  feeMaxNgn?: number;
}

// ── Support: problems desk customers raised with Stella about their sale ──
export type TicketKind = 'NOT_PAID' | 'WRONG_AMOUNT' | 'DEPOSIT_NOT_SEEN' | 'SPLIT_PROBLEM' | 'OTHER' | 'DESK_COMPLAINT';
export const TICKET_KIND_LABEL: Record<TicketKind, string> = {
  NOT_PAID: 'Not paid', WRONG_AMOUNT: 'Wrong amount', DEPOSIT_NOT_SEEN: 'Crypto not seen', SPLIT_PROBLEM: 'Split payout', OTHER: 'Other', DESK_COMPLAINT: 'Complaint about the desk',
};
export interface TicketFacts {
  status: SaleStatus;
  coin: string;
  network: string;
  amount: number | null;
  depositHash: string | null;
  depositSeenAt: string | null;
  depositConfirmedAt: string | null;
  ngnPerCoin: number | null;
  naira: number | null;
  transferFeeNgn: number | null;
  payTo: string | null;
  payouts: { amountNgn: number; bankName: string; account: string; accountName: string; outcome: string | null; bankStatus: string | null; providerId: string | null; sentAt: string | null; key: string }[];
  paidAt: string | null;
  reviewReason: string | null;
}
export interface Ticket {
  reference: string;
  kind: TicketKind;
  status: 'OPEN' | 'RESOLVED';
  desk: string | null;
  businessName: string | null;
  whatsapp: string;
  saleReference: string | null;
  said: { text: string; at: string }[];
  details: { txHash: string | null; coin: string | null; amount: number | null; expectedNgn: number | null };
  facts: TicketFacts | null;
  replies: { text: string; by: string; at: string }[];
  resolution: { note: string; by: string; at: string } | null;
  createdAt: string;
  updatedAt: string;
}
export interface TicketDetail extends Ticket {
  deskStatus: DeskStatus | null;
  sale: (Sale & { payouts?: SaleDetail['payouts']; payoutAccount?: SaleDetail['payoutAccount']; deposit?: SaleDetail['deposit'] }) | null;
  otherTickets: { reference: string; kind: TicketKind; status: 'OPEN' | 'RESOLVED'; createdAt: string; saleReference: string | null }[];
}
