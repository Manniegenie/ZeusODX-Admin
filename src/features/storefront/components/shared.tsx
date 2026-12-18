import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FLAG_LABEL, type DeskStatus, type RiskFlag, type SaleStatus, type SelfRateChecks, type SelfRateStatus, type Summary } from '../types/storefront';
import { when } from '../lib/format';

const TONES: Record<string, string> = {
  green: 'bg-green-50 dark:bg-green-950 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800',
  yellow: 'bg-yellow-50 dark:bg-yellow-950 text-yellow-800 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800',
  red: 'bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800',
  blue: 'bg-blue-50 dark:bg-blue-950 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800',
  gray: 'bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-600',
};

function Pill({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]}`}>{children}</span>;
}

const SALE_TONE: Record<SaleStatus, keyof typeof TONES> = {
  AWAITING_DEPOSIT: 'gray', AWAITING_ACCOUNT: 'yellow', AWAITING_FUNDS: 'yellow', SELLING: 'blue',
  PAYING: 'blue', PAID: 'green', NEEDS_REVIEW: 'red', RESOLVED: 'gray',
};
const SALE_LABEL: Record<SaleStatus, string> = {
  AWAITING_DEPOSIT: 'Awaiting deposit', AWAITING_ACCOUNT: 'Awaiting account', AWAITING_FUNDS: 'Awaiting funds',
  SELLING: 'Selling', PAYING: 'Paying', PAID: 'Paid', NEEDS_REVIEW: 'Needs review', RESOLVED: 'Resolved',
};

export const SaleStatusBadge = ({ status }: { status: SaleStatus }) => <Pill tone={SALE_TONE[status] || 'gray'}>{SALE_LABEL[status] || status}</Pill>;

export const DeskStatusBadge = ({ status }: { status: DeskStatus }) => (
  <Pill tone={status === 'active' ? 'green' : status === 'paused' ? 'yellow' : 'gray'}>{status[0].toUpperCase() + status.slice(1)}</Pill>
);

export const SelfRateBadge = ({ status }: { status: SelfRateStatus }) => {
  if (status === 'NONE') return <span className="text-xs text-muted-foreground">—</span>;
  const tone = status === 'APPROVED' ? 'green' : status === 'PENDING' ? 'yellow' : 'red';
  return <Pill tone={tone}>{status[0] + status.slice(1).toLowerCase()}</Pill>;
};

/** One figure at the top of a page; `to` makes it a link. */
export function Stat({ label, value, note, to }: { label: string; value: React.ReactNode; note?: React.ReactNode; to?: string }) {
  const card = (
    <Card className={`h-full space-y-1 p-4 ${to ? 'transition-colors hover:border-primary' : ''}`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-bold">{value}</div>
      {note ? <div className="text-xs text-muted-foreground">{note}</div> : null}
    </Card>
  );
  return to ? <Link to={to}>{card}</Link> : card;
}

export const RateModeLabel = ({ mode }: { mode: 'ZEUS' | 'SELF' | null }) =>
  <span className="text-sm">{mode === 'SELF' ? 'Self rate' : mode === 'ZEUS' ? 'ZeusODX rate' : '—'}</span>;

/** The automatic Self rate checks, one line each. */
export function ChecksList({ checks }: { checks?: SelfRateChecks }) {
  if (!checks) return <p className="text-sm text-muted-foreground">No checks run yet.</p>;
  const all: { key: keyof SelfRateChecks; ok: boolean; label: string; detail: string }[] = [
    { key: 'kyc', ok: !!checks.kyc?.ok, label: 'ZeusODX KYC', detail: `Level ${checks.kyc?.level ?? 0} (needs 2+)` },
    {
      key: 'cac',
      ok: !!checks.cac?.ok,
      label: 'CAC lookup',
      detail: checks.cac?.error || [checks.cac?.companyName, checks.cac?.companyStatus, checks.cac?.companyType].filter(Boolean).join(' · ') || '—',
    },
    {
      key: 'director',
      ok: !!checks.director?.ok,
      label: 'Director or proprietor',
      detail: checks.director?.ok
        ? `${checks.director.matchedName} (${checks.director.role}) matches ${checks.director.ownerName}`
        : `No director matches ${checks.director?.ownerName || 'the owner'} — ask for a CAC status report`,
    },
    { key: 'bankName', ok: !!checks.bankName?.ok, label: 'Business account name', detail: checks.bankName?.accountName || '—' },
  ];
  // A plain application (no business details) only runs the KYC check.
  const rows = all.filter((r) => typeof checks[r.key as 'kyc']?.ok === 'boolean');
  if (!rows.length) return <p className="text-sm text-muted-foreground">No checks run yet.</p>;
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="flex items-start gap-2 text-sm">
          {r.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />}
          <span><span className="font-medium">{r.label}:</span> {r.detail}</span>
        </li>
      ))}
      {checks.ranAt && <li className="text-xs text-muted-foreground">Checked {when(checks.ranAt)}</li>}
    </ul>
  );
}

export function Pager({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return (
    <div className="flex items-center justify-between pt-4 text-sm text-muted-foreground">
      <span>{total} total · page {page} of {pages}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</Button>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</Button>
      </div>
    </div>
  );
}

const FLAG_TONE: Record<RiskFlag, keyof typeof TONES> = { WATCH: 'yellow', HIGH_RISK: 'red', VIP: 'blue', KYC_REVIEW: 'yellow', FRAUD_SUSPECTED: 'red' };
export const RiskFlagBadge = ({ flag }: { flag: RiskFlag }) => <Pill tone={FLAG_TONE[flag]}>{FLAG_LABEL[flag]}</Pill>;

/** Shown on Storefront pages while ZeusODX's kill switch is on or coins are switched off. */
export function PlatformBanner({ summary }: { summary: Summary | null }) {
  if (!summary) return null;
  const ks = summary.killSwitch;
  const items: string[] = [];
  if (ks?.selling) items.push('Selling is paused for every desk');
  if (ks?.payouts || summary.withdrawalsDisabled) items.push(`Payouts are held${summary.heldPayouts ? ` (${summary.heldPayouts} waiting)` : ''}`);
  if (summary.disabledPairs?.length) items.push(`Switched off: ${summary.disabledPairs.join(', ')}`);
  if (summary.openAlerts) items.push(`${summary.openAlerts} open alert${summary.openAlerts === 1 ? '' : 's'}`);
  if (summary.openTickets) items.push(`${summary.openTickets} support ticket${summary.openTickets === 1 ? '' : 's'} open`);
  if (!items.length) return null;
  const urgent = ks?.selling || ks?.payouts || summary.withdrawalsDisabled;
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border px-4 py-3 text-sm ${urgent ? 'border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 text-red-900 dark:text-red-200' : 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950 text-yellow-900 dark:text-yellow-200'}`}>
      <AlertTriangle className="h-4 w-4 shrink-0" />
      {items.map((i) => <span key={i}>{i}</span>)}
      <span className="ml-auto flex gap-3">
        {summary.openTickets ? <Link to="/storefront/support" className="font-medium underline">Support</Link> : null}
        {summary.openAlerts ? <Link to="/storefront/compliance" className="font-medium underline">Alerts</Link> : null}
        {urgent || summary.disabledPairs?.length ? <Link to="/storefront/settings" className="font-medium underline">Platform controls</Link> : null}
      </span>
    </div>
  );
}
