import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, LockOpen, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TwoFAModal } from '@/components/TwoFAModal';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { usePermissions } from '@/core/hooks/usePermissions';
import {
  LOCK_CURRENCIES,
  LOCK_DURATIONS,
  getLockSummary,
  lockFunds,
  releaseLock,
  type FundLock,
  type LockSummary,
} from '../services/lockFundsService';

const fmtAmount = (n: number, currency: string) =>
  currency === 'NGNZ'
    ? `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
    : `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 8 })} ${currency}`;

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

// Same calendar maths as the server (UTC, clamped to month end) for the preview.
function addMonths(date: Date, months: number) {
  const d = new Date(date);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, lastDay));
  return d;
}

const errorText = (err: any, fallback: string) =>
  err?.response?.data?.error || err?.response?.data?.message || fallback;

const STATUS_LABEL: Record<FundLock['status'], string> = {
  active: 'Active',
  released: 'Released (date reached)',
  released_early: 'Released early',
};

export function LockFunds() {
  const titleCtx = useContext(DashboardTitleContext);
  const location = useLocation();
  const navigate = useNavigate();
  const { isSuperAdmin } = usePermissions();
  const navUser = (location.state ?? {}) as { user?: { _id?: string; id?: string; email?: string } };
  const userId = navUser.user?._id || navUser.user?.id;
  const userEmail = navUser.user?.email;

  const [summary, setSummary] = useState<LockSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [currency, setCurrency] = useState<string>('NGNZ');
  const [amount, setAmount] = useState('');
  const [months, setMonths] = useState<number>(3);
  const [reason, setReason] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [releaseTarget, setReleaseTarget] = useState<FundLock | null>(null);
  const [releaseReason, setReleaseReason] = useState('');
  const [twoFA, setTwoFA] = useState<null | 'lock' | 'release'>(null);

  useEffect(() => {
    titleCtx?.setTitle('Lock Funds');
    titleCtx?.setBreadcrumb(['User Management', 'Lock Funds']);
  }, [titleCtx]);

  const load = useCallback(async () => {
    if (!userId && !userEmail) return;
    try {
      setLoading(true);
      setSummary(await getLockSummary(userId ? { userId } : { email: userEmail }));
    } catch (err) {
      toast.error(errorText(err, 'Could not load fund locks'));
    } finally {
      setLoading(false);
    }
  }, [userId, userEmail]);

  useEffect(() => {
    if (isSuperAdmin) load();
  }, [isSuperAdmin, load]);

  const selected = useMemo(
    () => summary?.balances.find((b) => b.currency === currency),
    [summary, currency]
  );
  // What can still be locked: balance minus what's already locked.
  const lockable = selected ? Math.max(0, selected.balance - selected.locked) : 0;
  const releaseDate = addMonths(new Date(), months);

  if (!userId && !userEmail) {
    return (
      <div className="p-8">
        <Card>
          <CardHeader>
            <CardTitle>No User Selected</CardTitle>
            <CardDescription>Open a user from the users list, then choose Lock Funds.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/users')}>Go to Users</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="p-8">
        <Card>
          <CardHeader>
            <CardTitle>Super admins only</CardTitle>
            <CardDescription>Only super admins can lock or release a user's funds.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const startLock = () => {
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return toast.error('Enter an amount greater than 0');
    if (amt > lockable + 1e-12) return toast.error(`You can lock at most ${fmtAmount(lockable, currency)}`);
    setConfirmOpen(true);
  };

  const doLock = async (code: string) => {
    if (!summary) return;
    try {
      setBusy(true);
      const next = await lockFunds(
        { userId: summary.user._id, currency, amount: parseFloat(amount), months, reason: reason.trim() || undefined },
        code
      );
      setSummary(next);
      setTwoFA(null);
      setAmount('');
      setReason('');
      toast.success(`Locked ${fmtAmount(parseFloat(amount), currency)} until ${fmtDate(releaseDate.toISOString())}`);
    } catch (err) {
      toast.error(errorText(err, 'Could not lock funds'));
    } finally {
      setBusy(false);
    }
  };

  const doRelease = async (code: string) => {
    if (!releaseTarget) return;
    try {
      setBusy(true);
      const next = await releaseLock(releaseTarget._id, releaseReason.trim(), code);
      setSummary(next);
      toast.success(`Released ${fmtAmount(releaseTarget.amount, releaseTarget.currency)}`);
      setTwoFA(null);
      setReleaseTarget(null);
      setReleaseReason('');
    } catch (err) {
      toast.error(errorText(err, 'Could not release lock'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-6 md:px-10 mt-4 pb-12 space-y-6">
      <Button variant="outline" onClick={() => navigate(-1)}>
        ← Back
      </Button>

      <Card className="border border-gray-200 shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" /> Lock Funds
          </CardTitle>
          <CardDescription>
            {summary?.user.email || userEmail}
            {summary?.user.username ? ` · @${summary.user.username}` : ''}. Locked funds stay in the user's balance but
            can't be withdrawn, transferred, swapped or used for bills until the release date. They unlock
            automatically.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && !summary ? (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading balances…
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 border-b">
                    <th className="py-2 pr-4 font-medium">Coin</th>
                    <th className="py-2 pr-4 font-medium text-right">Balance</th>
                    <th className="py-2 pr-4 font-medium text-right">Locked</th>
                    <th className="py-2 font-medium text-right">Spendable</th>
                  </tr>
                </thead>
                <tbody>
                  {summary?.balances
                    .filter((b) => b.balance > 0 || b.locked > 0)
                    .map((b) => (
                      <tr key={b.currency} className="border-b last:border-0">
                        <td className="py-2 pr-4 font-medium">{b.currency}</td>
                        <td className="py-2 pr-4 text-right tabular-nums">{fmtAmount(b.balance, b.currency)}</td>
                        <td className={`py-2 pr-4 text-right tabular-nums ${b.locked > 0 ? 'text-orange-700 font-medium' : 'text-gray-400'}`}>
                          {b.locked > 0 ? fmtAmount(b.locked, b.currency) : '—'}
                        </td>
                        <td className="py-2 text-right tabular-nums">
                          {fmtAmount(b.spendable, b.currency)}
                          {b.locked > b.balance + 1e-12 && (
                            <span className="block text-xs text-red-600">Locked is more than the balance (balance was deducted)</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  {summary && !summary.balances.some((b) => b.balance > 0 || b.locked > 0) && (
                    <tr>
                      <td colSpan={4} className="py-3 text-gray-500">This user has no balance to lock.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border border-gray-200 shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">New lock</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm text-gray-500">Coin</Label>
            <Select value={currency} onValueChange={(v) => { setCurrency(v); setAmount(''); }}>
              <SelectTrigger className="w-full h-10 border border-gray-300">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white">
                {LOCK_CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-gray-500">Duration</Label>
            <div className="grid grid-cols-4 gap-2">
              {LOCK_DURATIONS.map((m) => (
                <Button
                  key={m}
                  type="button"
                  variant={months === m ? 'default' : 'outline'}
                  className={months === m ? 'text-white' : 'border-gray-300'}
                  onClick={() => setMonths(m)}
                >
                  {m} months
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm text-gray-500" htmlFor="lock-amount">Amount</Label>
              <span className="text-xs text-gray-500">Can lock: {fmtAmount(lockable, currency)}</span>
            </div>
            <div className="flex gap-2">
              <Input
                id="lock-amount"
                type="number"
                min="0"
                step="any"
                className="h-10 border-gray-300"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
              />
              <Button
                type="button"
                variant="outline"
                className="h-10 border-gray-300 whitespace-nowrap"
                disabled={lockable <= 0}
                onClick={() => setAmount(String(lockable))}
              >
                Entire balance
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm text-gray-500" htmlFor="lock-reason">Reason (internal)</Label>
            <Input
              id="lock-reason"
              className="h-10 border-gray-300"
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Savings plan agreed with user"
            />
          </div>

          <div className="md:col-span-2 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-700">
              Unlocks automatically on <strong>{fmtDate(releaseDate.toISOString())}</strong>.
            </p>
            <Button
              className="text-white bg-orange-600 hover:bg-orange-700"
              disabled={busy || !amount || lockable <= 0}
              onClick={startLock}
            >
              <Lock className="h-4 w-4 mr-2" /> Lock funds
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border border-gray-200 shadow-none">
        <CardHeader>
          <CardTitle className="text-lg">Active locks</CardTitle>
        </CardHeader>
        <CardContent>
          {!summary?.activeLocks.length ? (
            <p className="text-sm text-gray-500">No active locks.</p>
          ) : (
            <div className="space-y-3">
              {summary.activeLocks.map((l) => (
                <div key={l._id} className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border border-orange-200 bg-orange-50/50 rounded-lg p-4">
                  <div className="text-sm space-y-1">
                    <p className="font-semibold">{fmtAmount(l.amount, l.currency)} · {l.durationMonths} months</p>
                    <p className="text-gray-600">
                      Locked {fmtDate(l.lockedAt)} → unlocks <strong>{fmtDate(l.releaseAt)}</strong>
                      {l.lockedBy?.email ? ` · by ${l.lockedBy.email}` : ''}
                    </p>
                    {l.reason && <p className="text-gray-500">Reason: {l.reason}</p>}
                  </div>
                  <Button
                    variant="outline"
                    className="border-gray-300"
                    disabled={busy}
                    onClick={() => setReleaseTarget(l)}
                  >
                    <LockOpen className="h-4 w-4 mr-2" /> Release early
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {!!summary?.history.length && (
        <Card className="border border-gray-200 shadow-none">
          <CardHeader>
            <CardTitle className="text-lg">History</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="py-2 pr-4 font-medium">Amount</th>
                  <th className="py-2 pr-4 font-medium">Locked</th>
                  <th className="py-2 pr-4 font-medium">Released</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.history.map((l) => (
                  <tr key={l._id} className="border-b last:border-0">
                    <td className="py-2 pr-4 tabular-nums">{fmtAmount(l.amount, l.currency)}</td>
                    <td className="py-2 pr-4">{fmtDate(l.lockedAt)} ({l.durationMonths} mo)</td>
                    <td className="py-2 pr-4">{fmtDate(l.releasedAt)}</td>
                    <td className="py-2">
                      {STATUS_LABEL[l.status]}
                      {l.status === 'released_early' && l.releasedBy?.email ? ` by ${l.releasedBy.email}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-white w-full max-w-md text-black/90 border border-gray-200 shadow-lg">
          <DialogHeader>
            <DialogTitle>Confirm fund lock</DialogTitle>
          </DialogHeader>
          <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
            <p><strong>User:</strong> {summary?.user.email}</p>
            <p><strong>Amount:</strong> {amount && fmtAmount(parseFloat(amount), currency)}</p>
            <p><strong>Duration:</strong> {months} months</p>
            <p><strong>Unlocks:</strong> {fmtDate(releaseDate.toISOString())}</p>
            {reason.trim() && <p><strong>Reason:</strong> {reason.trim()}</p>}
          </div>
          <p className="text-sm text-gray-600">
            The user will still see this amount in their balance but can't spend, withdraw or swap it until it unlocks.
          </p>
          <DialogFooter>
            <Button variant="outline" className="border border-gray-300" onClick={() => setConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-orange-600 hover:bg-orange-700 text-white"
              onClick={() => { setConfirmOpen(false); setTwoFA('lock'); }}
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!releaseTarget && twoFA !== 'release'} onOpenChange={(v) => { if (!v) { setReleaseTarget(null); setReleaseReason(''); } }}>
        <DialogContent className="bg-white w-full max-w-md text-black/90 border border-gray-200 shadow-lg">
          <DialogHeader>
            <DialogTitle>Release lock early?</DialogTitle>
          </DialogHeader>
          <p className="text-sm">
            {releaseTarget && fmtAmount(releaseTarget.amount, releaseTarget.currency)} becomes spendable immediately
            instead of on {fmtDate(releaseTarget?.releaseAt)}.
          </p>
          <div className="space-y-2">
            <Label className="text-sm text-gray-500" htmlFor="release-reason">Reason (internal)</Label>
            <Input
              id="release-reason"
              className="h-10 border-gray-300"
              value={releaseReason}
              maxLength={500}
              onChange={(e) => setReleaseReason(e.target.value)}
              placeholder="e.g. Approved by management"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" className="border border-gray-300" onClick={() => { setReleaseTarget(null); setReleaseReason(''); }}>
              Cancel
            </Button>
            <Button className="text-white" onClick={() => setTwoFA('release')}>
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TwoFAModal
        open={twoFA === 'lock'}
        title="Confirm fund lock"
        description={`Lock ${amount ? fmtAmount(parseFloat(amount), currency) : ''} for ${months} months.`}
        loading={busy}
        onClose={() => setTwoFA(null)}
        onConfirm={doLock}
      />
      <TwoFAModal
        open={twoFA === 'release'}
        title="Confirm early release"
        description={releaseTarget ? `Release ${fmtAmount(releaseTarget.amount, releaseTarget.currency)} now.` : undefined}
        loading={busy}
        onClose={() => { setTwoFA(null); setReleaseTarget(null); setReleaseReason(''); }}
        onConfirm={doRelease}
      />
    </div>
  );
}
