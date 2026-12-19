import { useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Snowflake } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TwoFAModal } from '@/components/TwoFAModal';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { usePermissions } from '@/core/hooks/usePermissions';
import { getFreeze, liftFreeze, setFreeze, type FreezeSummary, type FundFreeze } from '../services/lockFundsService';

const naira = (n: number) => `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`;
const coin = (n: number, c: string) => (c === 'NGNZ' ? naira(n) : `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 8 })} ${c}`);
const when = (d?: string | null) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const errorText = (err: any, fallback: string) => err?.response?.data?.error || err?.response?.data?.message || fallback;
const STATUS: Record<FundFreeze['status'], string> = { ACTIVE: 'Filling: waiting for deposits', FILLED: 'Full: holding', LIFTED: 'Lifted' };

function Pieces({ f }: { f: FundFreeze }) {
  if (!f.pieces.length) return <p className="text-sm text-gray-500">Nothing frozen yet.</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-gray-500 border-b">
          <th className="py-2 pr-4 font-medium">Frozen</th>
          <th className="py-2 pr-4 font-medium text-right">Worth then</th>
          <th className="py-2 pr-4 font-medium">From</th>
          <th className="py-2 font-medium">When</th>
        </tr>
      </thead>
      <tbody>
        {f.pieces.map((p, i) => (
          <tr key={i} className="border-b last:border-0">
            <td className="py-2 pr-4 tabular-nums font-medium">{coin(p.amount, p.currency)}</td>
            <td className="py-2 pr-4 tabular-nums text-right">{naira(p.ngnValue)}</td>
            <td className="py-2 pr-4">{p.source === 'BALANCE' ? 'Balance when set' : `Deposit${p.reference ? ` ${p.reference}` : ''}`}</td>
            <td className="py-2">{when(p.at)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Silent freeze for one user: super admins only, every change needs a 2FA code. */
export function SilentFreeze() {
  const titleCtx = useContext(DashboardTitleContext);
  const location = useLocation();
  const navigate = useNavigate();
  const { isSuperAdmin } = usePermissions();
  const navUser = (location.state ?? {}) as { user?: { _id?: string; id?: string; email?: string } };
  const userId = navUser.user?._id || navUser.user?.id;
  const userEmail = navUser.user?.email;

  const [data, setData] = useState<FreezeSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState('');
  const [reason, setReason] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [liftOpen, setLiftOpen] = useState(false);
  const [liftReason, setLiftReason] = useState('');
  const [twoFA, setTwoFA] = useState<null | 'set' | 'lift'>(null);

  useEffect(() => {
    titleCtx?.setTitle('Silent Freeze');
    titleCtx?.setBreadcrumb(['User Management', 'Silent Freeze']);
  }, [titleCtx]);

  const load = useCallback(async () => {
    if (!userId && !userEmail) return;
    try {
      setLoading(true);
      setData(await getFreeze(userId ? { userId } : { email: userEmail }));
    } catch (err) {
      toast.error(errorText(err, 'Could not load the freeze'));
    } finally {
      setLoading(false);
    }
  }, [userId, userEmail]);

  useEffect(() => { if (isSuperAdmin) load(); }, [isSuperAdmin, load]);

  if (!userId && !userEmail) {
    return (
      <div className="p-8">
        <Card>
          <CardHeader>
            <CardTitle>No User Selected</CardTitle>
            <CardDescription>Open a user from the users list, then choose Silent Freeze.</CardDescription>
          </CardHeader>
          <CardContent><Button onClick={() => navigate('/users')}>Go to Users</Button></CardContent>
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
            <CardDescription>Only super admins can freeze a user's funds.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const amount = parseFloat(target);
  const open = data?.open || null;

  const doSet = async (code: string) => {
    if (!data) return;
    try {
      setBusy(true);
      const next = await setFreeze({ userId: data.user._id, targetNgn: amount, reason: reason.trim() || undefined }, code);
      setData(next);
      setTwoFA(null);
      setTarget('');
      setReason('');
      toast.success(next.open?.status === 'FILLED' ? `Frozen ${naira(next.open.frozenNgn)} in full` : `Frozen ${naira(next.open?.frozenNgn || 0)} so far. Deposits will top it up.`);
    } catch (err) {
      toast.error(errorText(err, 'Could not set the freeze'));
    } finally {
      setBusy(false);
    }
  };

  const doLift = async (code: string) => {
    if (!open) return;
    try {
      setBusy(true);
      setData(await liftFreeze(open._id, liftReason.trim(), code));
      setTwoFA(null);
      setLiftReason('');
      toast.success('Freeze lifted. Everything it held is spendable again.');
    } catch (err) {
      toast.error(errorText(err, 'Could not lift the freeze'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-6 md:px-10 mt-4 pb-12 space-y-6">
      <Button variant="outline" onClick={() => navigate(-1)}>← Back</Button>

      <Card className="border border-gray-200 shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Snowflake className="h-5 w-5" /> Silent Freeze</CardTitle>
          <CardDescription>
            {data?.user.email || userEmail}
            {data?.user.username ? ` · @${data.user.username}` : ''}. Enter a naira amount: the user's money is frozen up to that
            value, first from what they hold now, then from each deposit until it's reached. Anything above it stays withdrawable.
            The user still sees their full balance and is never told; a blocked spend shows the ordinary "insufficient balance".
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading && !data ? (
            <div className="flex items-center gap-2 text-sm text-gray-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
          ) : open ? (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border border-sky-200 bg-sky-50/60 rounded-lg p-4">
                <div className="text-sm space-y-1">
                  <p className="font-semibold">{naira(open.frozenNgn)} of {naira(open.targetNgn)} frozen · {STATUS[open.status]}</p>
                  <p className="text-gray-600">Set {when(open.createdAt)}{open.setBy?.email ? ` by ${open.setBy.email}` : ''}</p>
                  {open.reason && <p className="text-gray-500">Reason: {open.reason}</p>}
                  {!!data?.frozen.length && <p className="text-gray-600">Held now: {data.frozen.map((x) => coin(x.amount, x.currency)).join(', ')}</p>}
                </div>
                <Button variant="outline" className="border-gray-300" disabled={busy} onClick={() => setLiftOpen(true)}>Lift freeze</Button>
              </div>
              <Pieces f={open} />
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-sm text-gray-500" htmlFor="freeze-amount">Amount to freeze (₦)</Label>
                <Input id="freeze-amount" type="number" min="1" step="any" className="h-10 border-gray-300" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="e.g. 500000" />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-gray-500" htmlFor="freeze-reason">Reason (internal)</Label>
                <Input id="freeze-reason" className="h-10 border-gray-300" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Disputed deposit under review" />
              </div>
              <div className="md:col-span-2 flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-gray-50 border border-gray-200 rounded-lg p-4">
                <p className="text-sm text-gray-700">Coins are valued at today's price and the offramp rate, NGNZ first, then USDT, USDC, BTC, ETH and the rest.</p>
                <Button className="text-white bg-sky-700 hover:bg-sky-800" disabled={busy || !(amount >= 1)} onClick={() => setConfirmOpen(true)}>
                  <Snowflake className="h-4 w-4 mr-2" /> Freeze
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {!!data?.history.length && (
        <Card className="border border-gray-200 shadow-none">
          <CardHeader><CardTitle className="text-lg">Past freezes</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {data.history.map((f) => (
              <div key={f._id} className="text-sm border-b last:border-0 pb-3">
                <p className="font-medium">{naira(f.frozenNgn)} of {naira(f.targetNgn)} · set {when(f.createdAt)}{f.setBy?.email ? ` by ${f.setBy.email}` : ''}</p>
                <p className="text-gray-600">Lifted {when(f.liftedAt)}{f.liftedBy?.email ? ` by ${f.liftedBy.email}` : ''}{f.liftReason ? `: ${f.liftReason}` : ''}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="bg-white w-full max-w-md text-black/90 border border-gray-200 shadow-lg">
          <DialogHeader><DialogTitle>Confirm silent freeze</DialogTitle></DialogHeader>
          <div className="bg-gray-50 p-4 rounded-lg space-y-2 text-sm">
            <p><strong>User:</strong> {data?.user.email}</p>
            <p><strong>Freeze up to:</strong> {amount >= 1 ? naira(amount) : ''}</p>
            {reason.trim() && <p><strong>Reason:</strong> {reason.trim()}</p>}
          </div>
          <p className="text-sm text-gray-600">What they hold now is frozen straight away; deposits fill the rest. Only a super admin can lift it.</p>
          <DialogFooter>
            <Button variant="outline" className="border border-gray-300" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button className="bg-sky-700 hover:bg-sky-800 text-white" onClick={() => { setConfirmOpen(false); setTwoFA('set'); }}>Continue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={liftOpen} onOpenChange={(v) => { setLiftOpen(v); if (!v) setLiftReason(''); }}>
        <DialogContent className="bg-white w-full max-w-md text-black/90 border border-gray-200 shadow-lg">
          <DialogHeader><DialogTitle>Lift the freeze?</DialogTitle></DialogHeader>
          <p className="text-sm">Everything it holds ({open ? naira(open.frozenNgn) : ''}) becomes spendable straight away.</p>
          <div className="space-y-2">
            <Label className="text-sm text-gray-500" htmlFor="lift-reason">Reason (internal)</Label>
            <Input id="lift-reason" className="h-10 border-gray-300" value={liftReason} maxLength={500} onChange={(e) => setLiftReason(e.target.value)} placeholder="e.g. Review cleared" />
          </div>
          <DialogFooter>
            <Button variant="outline" className="border border-gray-300" onClick={() => { setLiftOpen(false); setLiftReason(''); }}>Cancel</Button>
            <Button className="text-white" onClick={() => { setLiftOpen(false); setTwoFA('lift'); }}>Continue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TwoFAModal open={twoFA === 'set'} title="Confirm silent freeze" description={amount >= 1 ? `Freeze up to ${naira(amount)}.` : undefined} loading={busy} onClose={() => setTwoFA(null)} onConfirm={doSet} />
      <TwoFAModal open={twoFA === 'lift'} title="Confirm lifting the freeze" description={open ? `Release ${naira(open.frozenNgn)}.` : undefined} loading={busy} onClose={() => setTwoFA(null)} onConfirm={doLift} />
    </div>
  );
}
