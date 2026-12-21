import { useCallback, useContext, useEffect, useState } from 'react';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { RefreshCw, ShieldAlert, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import axios from '@/core/services/axios';

// Withdrawals held by the server for super admin approval: worth $20,000 or
// more, or of unknown USD value (services/withdrawalGuard.js on the server).
// Approve sends the payout; reject returns the money to the customer.
// Both need a 2FA code - the axios interceptor prompts for it.

interface HeldWithdrawal {
  id: string;
  createdAt: string;
  status: 'AWAITING_APPROVAL' | 'PROCESSING';
  kind: 'CRYPTO' | 'NGNZ';
  currency: string;
  amount: number;
  fee?: number;
  usdValue?: number | null;
  reasons: string[];
  destination: string;
  customer: { _id: string; email?: string; username?: string; phonenumber?: string; firstname?: string; lastname?: string; kycLevel?: number };
}

// Payouts Obiex never clearly answered (timeout / 5xx): the money is held
// until someone checks the Obiex dashboard (server: adminRoutes/withdrawalReview.js).
interface Unconfirmed {
  id: string;
  createdAt: string;
  since: string;
  reason: string;
  kind: 'CRYPTO' | 'NGNZ';
  currency: string;
  amount: number;
  sentAmount: number | null;
  reference: string | null;
  providerKey: string | null;
  destination: string;
  customer: { _id: string; email?: string; username?: string; phonenumber?: string; firstname?: string; lastname?: string };
}

const usd = (v?: number | null) => (v == null ? 'unknown' : `$${Math.round(v).toLocaleString('en-US')}`);

export function HeldWithdrawals() {
  const titleCtx = useContext(DashboardTitleContext);
  const [items, setItems] = useState<HeldWithdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<HeldWithdrawal | null>(null);
  const [reason, setReason] = useState('');
  const [stuck, setStuck] = useState<Unconfirmed[]>([]);
  const [settling, setSettling] = useState<{ item: Unconfirmed; outcome: 'sent' | 'refund' } | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    titleCtx?.setTitle('Held Withdrawals');
    titleCtx?.setBreadcrumb(['Held Withdrawals']);
  }, [titleCtx]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [res, unconfirmed] = await Promise.all([axios.get('/admin/withdrawal-review'), axios.get('/admin/withdrawal-review/unconfirmed')]);
      setItems(res.data?.data || []);
      setStuck(unconfirmed.data?.data || []);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string; error?: string } } };
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to load held withdrawals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const act = async (w: HeldWithdrawal, action: 'approve' | 'reject', body: Record<string, string> = {}) => {
    setBusyId(w.id);
    try {
      const res = await axios.post(`/admin/withdrawal-review/${w.id}/${action}`, body);
      toast.success(res.data?.message || (action === 'approve' ? 'Approved' : 'Rejected'));
      setRejecting(null);
      setReason('');
      await load();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string; error?: string } } };
      toast.error(err.response?.data?.message || err.response?.data?.error || `Failed to ${action}`);
    } finally {
      setBusyId(null);
    }
  };

  const settle = async () => {
    if (!settling) return;
    const { item, outcome } = settling;
    setBusyId(item.id);
    try {
      const res = await axios.post(`/admin/withdrawal-review/unconfirmed/${item.id}/resolve`, { outcome, note });
      toast.success(res.data?.message || 'Done');
      setSettling(null);
      setNote('');
      await load();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string; error?: string } } };
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><ShieldAlert className="w-5 h-5" /> Withdrawals awaiting approval</h2>
          <p className="text-sm text-muted-foreground">
            Held automatically when worth $20,000 or more. The customer's funds stay set aside until you approve (sends the payout) or reject (returns the funds).
          </p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading} className="gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {!loading && items.length === 0 && (
        <Card><CardContent className="py-10 text-center text-muted-foreground">Nothing waiting for approval.</CardContent></Card>
      )}

      {items.map((w) => (
        <Card key={w.id}>
          <CardContent className="py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{w.kind === 'NGNZ' ? 'Bank' : 'Crypto'}</Badge>
                <span className="text-lg font-semibold">{w.amount.toLocaleString('en-US')} {w.currency}</span>
                <span className="text-sm text-muted-foreground">≈ {usd(w.usdValue)}</span>
                {w.status === 'PROCESSING' && <Badge>Processing</Badge>}
              </div>
              <span className="text-xs text-muted-foreground">{new Date(w.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm space-y-1">
              <div><span className="text-muted-foreground">Customer: </span>
                {[w.customer.firstname, w.customer.lastname].filter(Boolean).join(' ') || '-'} · {w.customer.email || '-'} · @{w.customer.username || '-'} · {w.customer.phonenumber || '-'} · KYC {w.customer.kycLevel ?? '-'}
              </div>
              <div className="break-all"><span className="text-muted-foreground">To: </span>{w.destination}</div>
              {w.reasons.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {w.reasons.map((r) => <Badge key={r} variant="secondary">{r}</Badge>)}
                </div>
              )}
            </div>
            {w.status === 'AWAITING_APPROVAL' && (
              <div className="flex gap-2 pt-1">
                <Button onClick={() => act(w, 'approve')} disabled={busyId === w.id} className="gap-2">
                  <CheckCircle2 className="w-4 h-4" /> Approve & send
                </Button>
                <Button variant="destructive" onClick={() => { setRejecting(w); setReason(''); }} disabled={busyId === w.id} className="gap-2">
                  <XCircle className="w-4 h-4" /> Reject & refund
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      <div className="pt-6">
        <h2 className="text-lg font-semibold flex items-center gap-2"><HelpCircle className="w-5 h-5" /> Not confirmed by Obiex</h2>
        <p className="text-sm text-muted-foreground">
          Obiex didn't clearly answer these payouts (timeout or server error), so we don't know if they were sent. The money stays held.
          Find the reference in the Obiex dashboard first. If Obiex paid it, mark it sent. If it isn't there, refund it. Never refund one Obiex paid: the customer would be paid twice.
        </p>
      </div>

      {!loading && stuck.length === 0 && (
        <Card><CardContent className="py-10 text-center text-muted-foreground">No unconfirmed payouts.</CardContent></Card>
      )}

      {stuck.map((u) => (
        <Card key={u.id}>
          <CardContent className="py-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline">{u.kind === 'NGNZ' ? 'Bank' : 'Crypto'}</Badge>
                <span className="text-lg font-semibold">{u.amount.toLocaleString('en-US')} {u.currency}</span>
                {u.sentAmount != null && <span className="text-sm text-muted-foreground">({u.sentAmount.toLocaleString('en-US')} to the bank)</span>}
              </div>
              <span className="text-xs text-muted-foreground">unconfirmed since {new Date(u.since).toLocaleString()}</span>
            </div>
            <div className="text-sm space-y-1">
              <div><span className="text-muted-foreground">Customer: </span>
                {[u.customer.firstname, u.customer.lastname].filter(Boolean).join(' ') || '-'} · {u.customer.email || '-'} · @{u.customer.username || '-'}
              </div>
              <div className="break-all"><span className="text-muted-foreground">To: </span>{u.destination}</div>
              <div className="break-all"><span className="text-muted-foreground">Look up in Obiex: </span><span className="font-mono">{u.reference || '-'}</span>{u.providerKey && <> · key <span className="font-mono">{u.providerKey}</span></>}</div>
              <div><span className="text-muted-foreground">What Obiex said: </span>{u.reason || '-'}</div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button onClick={() => { setSettling({ item: u, outcome: 'sent' }); setNote(''); }} disabled={busyId === u.id} className="gap-2">
                <CheckCircle2 className="w-4 h-4" /> Obiex sent it
              </Button>
              <Button variant="destructive" onClick={() => { setSettling({ item: u, outcome: 'refund' }); setNote(''); }} disabled={busyId === u.id} className="gap-2">
                <XCircle className="w-4 h-4" /> Not in Obiex: refund
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <Dialog open={!!settling} onOpenChange={(v) => { if (!v) setSettling(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{settling?.outcome === 'sent' ? 'Mark as sent?' : 'Refund this payout?'}</DialogTitle>
            <DialogDescription>
              {settling && (settling.outcome === 'sent'
                ? `Only if the Obiex dashboard shows ${settling.item.reference || 'it'} paid. It's marked successful and nothing else changes.`
                : `Only if ${settling.item.reference || 'it'} is not in the Obiex dashboard. ${settling.item.amount.toLocaleString('en-US')} ${settling.item.currency} goes back to the customer's balance. If Obiex did pay it, the customer is paid twice.`)}
            </DialogDescription>
          </DialogHeader>
          <Input placeholder="What the Obiex dashboard shows (kept on the transaction)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setSettling(null)}>Cancel</Button>
            <Button variant={settling?.outcome === 'refund' ? 'destructive' : 'default'} disabled={!settling || note.trim().length < 3 || busyId === settling?.item.id} onClick={settle}>
              {settling?.outcome === 'sent' ? 'Mark as sent' : 'Refund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!rejecting} onOpenChange={(v) => { if (!v) setRejecting(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this withdrawal?</DialogTitle>
            <DialogDescription>
              {rejecting && `${rejecting.amount.toLocaleString('en-US')} ${rejecting.currency} goes back to the customer's balance.`}
            </DialogDescription>
          </DialogHeader>
          <Input placeholder="Reason (kept on the transaction)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" disabled={!rejecting || busyId === rejecting?.id} onClick={() => rejecting && act(rejecting, 'reject', { reason })}>
              Reject & refund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
