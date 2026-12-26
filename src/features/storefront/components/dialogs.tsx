import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import type { Desk, DeskDetail, DeskUpdate, ResolveOutcome, SaleDetail } from '../types/storefront';
import { SaleStatusBadge } from './shared';
import { naira, phone, when, useIsSuperAdmin } from '../lib/format';

const toNum = (v: string) => (v.trim() === '' ? undefined : Number(v));

/** Approve a Self rate application: monthly payout limit, optionally a fee for this desk. */
export function ApproveDialog({ slug, open, onOpenChange, onDone, suggestedLimit }: {
  slug: string; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void; suggestedLimit?: number;
}) {
  const [limit, setLimit] = useState('');
  const [pct, setPct] = useState('');
  const [min, setMin] = useState('');
  const [max, setMax] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) { setLimit(suggestedLimit ? String(suggestedLimit) : ''); setPct(''); setMin(''); setMax(''); }
  }, [open, suggestedLimit]);

  const submit = async () => {
    const payoutLimitNgn = Number(limit);
    if (!(payoutLimitNgn > 0)) return toast.error('Set a monthly payout limit.');
    setBusy(true);
    try {
      await StorefrontService.approve(slug, { payoutLimitNgn, feePct: toNum(pct), feeMinNgn: toNum(min), feeMaxNgn: toNum(max) });
      toast.success(`Self rate approved for @${slug}`);
      onOpenChange(false);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approve Self rate for @{slug}</DialogTitle>
          <DialogDescription>The owner can then set their own rates and pay customers from their NGNZ balance.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Monthly payout limit (₦)</Label>
            <Input type="number" min={0} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="e.g. 50000000" />
            {suggestedLimit ? <p className="text-xs text-muted-foreground">Their declared monthly volume: {naira(suggestedLimit)}</p> : null}
          </div>
          <div>
            <Label>Fee for this desk (leave blank to use Platform controls)</Label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              <Input type="number" step="0.01" min={0} value={pct} onChange={(e) => setPct(e.target.value)} placeholder="%" />
              <Input type="number" min={0} value={min} onChange={(e) => setMin(e.target.value)} placeholder="Min ₦" />
              <Input type="number" min={0} value={max} onChange={(e) => setMax(e.target.value)} placeholder="Max ₦" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Approving…' : 'Approve'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Reject (or revoke) Self rate, with the reason the owner will see. */
export function RejectDialog({ slug, open, onOpenChange, onDone, revoke = false }: {
  slug: string; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void; revoke?: boolean;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setReason(''); }, [open]);

  const submit = async () => {
    if (reason.trim().length < 3) return toast.error('Give the reason the owner will see.');
    setBusy(true);
    try {
      await StorefrontService.reject(slug, reason.trim());
      toast.success(revoke ? `Self rate revoked for @${slug}` : `Application rejected for @${slug}`);
      onOpenChange(false);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{revoke ? 'Revoke' : 'Reject'} Self rate for @{slug}</DialogTitle>
          <DialogDescription>The desk goes back to ZeusODX rate. The owner sees this reason in the app and by push notification.</DialogDescription>
        </DialogHeader>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} maxLength={300} placeholder="e.g. Your name doesn't match a director on the CAC record. Upload a CAC status report." />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button variant="destructive" onClick={submit} disabled={busy}>{busy ? 'Saving…' : revoke ? 'Revoke' : 'Reject'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Desk controls: status, limits, markdown, and for approved Self rate desks the payout limit and fee. */
export function EditDeskDialog({ desk, open, onOpenChange, onDone }: {
  desk: Desk; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void;
}) {
  const approved = desk.selfRate.status === 'APPROVED';
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setForm({
      status: desk.status,
      reason: '',
      businessName: desk.businessName || '',
      perTradeMaxNgn: String(desk.perTradeMaxNgn ?? ''),
      dailyMaxNgn: String(desk.dailyMaxNgn ?? ''),
      markdownNgnPerUsd: String(desk.markdownNgnPerUsd ?? ''),
      payoutLimitNgn: String(desk.selfRate.payoutLimitNgn || ''),
      feePct: String(desk.selfRate.fee.pct),
      feeMinNgn: String(desk.selfRate.fee.minNgn),
      feeMaxNgn: String(desk.selfRate.fee.maxNgn),
    });
  }, [open, desk]);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async () => {
    const update: DeskUpdate = {};
    if (form.status !== desk.status) {
      if ((form.reason || '').trim().length < 3) return toast.error('Give a reason for changing the status. The owner is told it.');
      update.status = form.status as Desk['status'];
      update.reason = form.reason.trim();
    }
    if ((form.businessName || '').trim() && form.businessName.trim() !== (desk.businessName || '')) update.businessName = form.businessName.trim();
    const changed = (k: keyof DeskUpdate, current: number | undefined) => {
      const v = toNum(form[k] ?? '');
      if (v !== undefined && v !== current) (update[k] as number) = v;
    };
    changed('perTradeMaxNgn', desk.perTradeMaxNgn);
    changed('dailyMaxNgn', desk.dailyMaxNgn);
    changed('markdownNgnPerUsd', desk.markdownNgnPerUsd);
    if (approved) {
      changed('payoutLimitNgn', desk.selfRate.payoutLimitNgn);
      changed('feePct', desk.selfRate.fee.pct);
      changed('feeMinNgn', desk.selfRate.fee.minNgn);
      changed('feeMaxNgn', desk.selfRate.fee.maxNgn);
    }
    if (!Object.keys(update).length) return onOpenChange(false);
    setBusy(true);
    try {
      await StorefrontService.updateDesk(desk.slug, update);
      toast.success('Desk updated');
      onOpenChange(false);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const field = (k: string, label: string, hint?: string) => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type="number" min={0} step="any" value={form[k] ?? ''} onChange={set(k)} />
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit @{desk.slug}</DialogTitle>
          <DialogDescription>Changes take effect on the desk's next sale.</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-1.5">
            <Label>Business name</Label>
            <Input value={form.businessName ?? ''} onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))} maxLength={60} />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active (taking trades)</SelectItem>
                <SelectItem value="paused">Paused</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
            {form.status !== desk.status ? (
              <Textarea
                value={form.reason ?? ''}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                rows={2}
                maxLength={500}
                placeholder="Reason (required, sent to the owner)"
              />
            ) : null}
          </div>
          {field('perTradeMaxNgn', 'Per-trade limit (₦)', '0 = no limit')}
          {field('dailyMaxNgn', 'Daily limit (₦)', '0 = no limit')}
          {field('markdownNgnPerUsd', 'Markdown (₦ per $1)', 'ZeusODX rate mode')}
          <div />
          {approved ? (
            <>
              <div className="col-span-2 border-t pt-3 text-sm font-medium">Self rate</div>
              {field('payoutLimitNgn', 'Monthly payout limit (₦)')}
              {field('feePct', 'Fee (%)')}
              {field('feeMinNgn', 'Fee minimum (₦)')}
              {field('feeMaxNgn', 'Fee maximum (₦)')}
            </>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const OUTCOMES: { value: ResolveOutcome; label: string }[] = [
  { value: 'PAID_MANUALLY', label: 'Customer paid manually' },
  { value: 'REFUNDED_CUSTOMER', label: 'Crypto refunded to the customer' },
  { value: 'NO_ACTION', label: 'No action needed' },
];

/** One sale in full; super admins can resolve one under review or waiting for funds. */
export function SaleDialog({ reference, open, onOpenChange, onChanged }: {
  reference: string | null; open: boolean; onOpenChange: (o: boolean) => void; onChanged: () => void;
}) {
  const isSuper = useIsSuperAdmin();
  const [sale, setSale] = useState<SaleDetail | null>(null);
  const [outcome, setOutcome] = useState<ResolveOutcome>('PAID_MANUALLY');
  const [note, setNote] = useState('');
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !reference) return;
    setSale(null); setNote(''); setOutcome('PAID_MANUALLY'); setChecked(false);
    StorefrontService.sale(reference).then(setSale).catch((err) => toast.error(errorMessage(err)));
  }, [open, reference]);

  const resolve = async () => {
    if (!sale) return;
    if (note.trim().length < 3) return toast.error('Add a note saying what was done.');
    if (sale.payoutUncertain && !checked) return toast.error('Check Obiex for this payout first, then tick the box.');
    setBusy(true);
    try {
      await StorefrontService.resolve(sale.reference, outcome, note.trim(), sale.payoutUncertain ? checked : undefined);
      toast.success(`${sale.reference} resolved`);
      onOpenChange(false);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const approvePay = async () => {
    if (!sale) return;
    if (note.trim().length < 3) return toast.error('Add a reason for paying over the limit.');
    setBusy(true);
    try {
      const done = await StorefrontService.approvePay(sale.reference, note.trim());
      toast.success(done.status === 'PAID' ? `${sale.reference} paid` : `${sale.reference} approved: ${done.status.replace(/_/g, ' ').toLowerCase()}`);
      onOpenChange(false);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const row = (label: string, value: React.ReactNode) => (
    <div className="grid grid-cols-3 gap-2 py-1 text-sm"><span className="text-muted-foreground">{label}</span><span className="col-span-2 break-words">{value ?? '—'}</span></div>
  );
  const resolvable = sale && ['NEEDS_REVIEW', 'AWAITING_FUNDS'].includes(sale.status);
  const limitHold = !!sale && sale.status === 'NEEDS_REVIEW' && /^Over the (desk's (per-trade|daily) limit|Self rate monthly payout limit)/.test(sale.reviewReason || '')
    && !sale.payoutUncertain && !sale.payout?.providerId && !sale.payouts?.length && sale.sale?.ok == null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">Sale {reference} {sale ? <SaleStatusBadge status={sale.status} /> : null}</DialogTitle>
          <DialogDescription>{sale ? `@${sale.desk}${sale.businessName ? ` · ${sale.businessName}` : ''} · ${sale.rateMode === 'SELF' ? 'Self rate' : 'ZeusODX rate'}` : 'Loading…'}</DialogDescription>
        </DialogHeader>
        {sale ? (
          <div className="space-y-4">
            {sale.reviewReason ? <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-3 text-sm text-red-800 dark:text-red-200"><b>Why it needs review:</b> {sale.reviewReason}</div> : null}
            {sale.payoutUncertain ? (
              <div className="rounded-md border border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950 p-3 text-sm text-orange-900 dark:text-orange-200">
                <b>Payout result unknown.</b> A payout was sent to Obiex and no answer came back, so the customer may already have been paid.
                Look it up on Obiex by its idempotency key <code className="rounded bg-background px-1">{sale.payoutKey}</code> before paying or refunding anyone.
              </div>
            ) : null}
            {sale.resolution ? <div className="rounded-md border bg-gray-50 dark:bg-gray-800 p-3 text-sm"><b>Resolved</b> ({sale.resolution.outcome.replace(/_/g, ' ').toLowerCase()}) by {sale.resolution.by}, {when(sale.resolution.at)}: {sale.resolution.note}</div> : null}
            <div className="divide-y rounded-md border px-3">
              {row('Customer', phone(sale.whatsapp))}
              {row('Coin', `${sale.amount ?? '—'} ${sale.coin} on ${sale.network}`)}
              {row('Deposit address', <code className="text-xs">{sale.address}</code>)}
              {!!sale.deposit?.from?.length && row('Sent from', sale.deposit.from.join(', '))}
              {row('Deposit', sale.deposit?.transactionId
                ? `${sale.deposit.transactionId} · ${sale.deposit.confirmedAt ? `confirmed ${when(sale.deposit.confirmedAt)}` : `seen ${when(sale.deposit.detectedAt || null)}, not confirmed yet`}`
                : 'Not yet')}
              {row('Rate used', sale.settlement?.ngnPerCoin
                ? `${naira(sale.settlement.ngnPerCoin)} per ${sale.coin}${{ QUOTE_HONOURED: ' (quote honoured: the desk changed its rate after quoting)', LOCKED_AT_DETECTION: ' (locked when the deposit was first seen: the desk changed its rate after)', LIVE: '' }[sale.settlement.basis || 'LIVE'] || ''}`
                : `Quoted ${naira(sale.quote?.ngnPerCoin)} (guide)`)}
              {row('Customer gets', naira(sale.settlement?.customerNgn))}
              {sale.rateMode === 'SELF' ? row('Fee', naira(sale.settlement?.feeNgn)) : row('Owner earning', naira(sale.settlement?.ownerEarningNgn))}
              {sale.payouts && sale.payouts.length > 1
                ? row('Paid to', <div className="space-y-1 text-right">{sale.payouts.map((p) => (
                    <div key={p.idempotencyKey}>{naira(p.amountNgn)} → {p.bankName} {p.accountNumber} · {p.accountName} <span className="text-muted-foreground">({p.outcome === 'PAID' ? `sent${p.bankStatus ? `, bank: ${p.bankStatus}` : ''}` : p.outcome === 'FAILED' ? `failed: ${p.error}` : p.outcome === 'UNKNOWN' ? `unclear, check ${p.idempotencyKey}` : 'not sent'})</span></div>
                  ))}</div>)
                : row('Pay to', sale.payoutAccount ? `${sale.payoutAccount.bankName} ${sale.payoutAccount.accountNumber} · ${sale.payoutAccount.accountName}` : 'Not chosen yet')}
              {!sale.payouts?.length && !!sale.splits?.length && row('Split asked for', sale.splits.map((x) => `${naira(x.amountNgn)} → ${x.bankName} ${x.accountNumber} · ${x.accountName}`).join('; ') + '; the rest to the account above')}
              {!!sale.settlement?.transferFeeNgn && row('Transfer fees', `${naira(sale.settlement.transferFeeNgn)} (from the customer's naira)`)}
              {!!sale.settlement?.splitDropped && row('Split not used', sale.settlement.splitDropped)}
              {sale.rateMode === 'ZEUS' ? row('Sale on Obiex', sale.sale?.ok === true ? `Done ${when(sale.sale.at)}${sale.sale.early ? ' (when the deposit was first seen, before it confirmed)' : ''}` : sale.sale?.ok === false ? `Failed: ${sale.sale.error}` : '—') : null}
              {sale.rateMode === 'SELF' ? row('Owner NGNZ', sale.selfRateFunds?.debitedAt ? `Debited ${naira(sale.selfRateFunds.debitNgn)} ${when(sale.selfRateFunds.debitedAt)}${sale.selfRateFunds.refundedAt ? ` · refunded ${when(sale.selfRateFunds.refundedAt)}` : sale.selfRateFunds.refundedNgn ? ` · ${naira(sale.selfRateFunds.refundedNgn)} given back (not sent)` : ''}` : 'Not debited') : null}
              {row('Payout', sale.payout?.providerId ? `Sent (${sale.payout.providerId})` : sale.payout?.error ? `Failed: ${sale.payout.error}` : '—')}
              {row('Opened', when(sale.createdAt))}
              {row('Paid', when(sale.paidAt))}
            </div>
            {resolvable && isSuper ? (
              <div className="space-y-3 rounded-md border p-3">
                <div className="text-sm font-medium">Resolve by hand</div>
                <p className="text-xs text-muted-foreground">Do the fix outside the system first (payout, refund, balance correction), then record it here. Resolving changes no balances.</p>
                <Select value={outcome} onValueChange={(v) => setOutcome(v as ResolveOutcome)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{OUTCOMES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select>
                <Textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What was done, with any reference" />
                {sale.payoutUncertain ? (
                  <label className="flex items-start gap-2 text-sm">
                    <input type="checkbox" className="mt-1" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
                    <span>I checked Obiex for <code>{sale.payoutKey}</code> and know whether the customer was paid.</span>
                  </label>
                ) : null}
                <div className="flex justify-end gap-2">
                  {limitHold ? <Button variant="outline" onClick={approvePay} disabled={busy}>{busy ? 'Paying…' : 'Approve and pay'}</Button> : null}
                  <Button onClick={resolve} disabled={busy}>{busy ? 'Saving…' : 'Mark resolved'}</Button>
                </div>
                {limitHold ? <p className="text-xs text-muted-foreground">Approve and pay sells the coin and pays the customer as normal, over the limit for this sale only. The note is the reason. Asks for a 2FA code.</p> : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

/** A push and email from ZeusODX to the desk's owner. */
export function MessageOwnerDialog({ slug, open, onOpenChange }: { slug: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setTitle(''); setBody(''); } }, [open]);

  const submit = async () => {
    if (title.trim().length < 2 || body.trim().length < 2) return toast.error('Write a title and a message.');
    setBusy(true);
    try {
      await StorefrontService.messageOwner(slug, title.trim(), body.trim());
      toast.success('Message sent');
      onOpenChange(false);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Message @{slug}</DialogTitle>
          <DialogDescription>Sent to the owner as a push notification and an email. Recorded in the desk's history.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5"><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. Your daily limit was raised" /></div>
          <div className="space-y-1.5"><Label>Message</Label><Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} maxLength={1000} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Sending…' : 'Send'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Set, change or remove a desk's special NGNZ rate (super admin; a reason each time). */
/** `startRemoving`: open straight on "Remove Storefront rate". */
export function SpecialRateDialog({ desk, open, onOpenChange, onDone, startRemoving = false }: {
  desk: DeskDetail; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void; startRemoving?: boolean;
}) {
  const [rate, setRate] = useState('');
  const [until, setUntil] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);
  useEffect(() => { if (open) { setRate(desk.specialRate ? String(desk.specialRate.marginNgn) : desk.generalMarginNgn != null ? String(desk.generalMarginNgn) : ''); setUntil(''); setReason(''); setRemoving(startRemoving && !!desk.specialRate); } }, [open, desk.specialRate, desk.generalMarginNgn, startRemoving]);
  const general = desk.generalNgnPerUsd;
  const obiex = desk.obiexNgnPerUsd;
  const n = Number(rate);
  const valid = rate.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= desk.specialMaxMarginNgn;
  const deskRate = obiex != null && valid ? Math.round((obiex - n) * 100) / 100 : null;

  const save = async () => {
    if (!valid) return toast.error(`Enter the desk's margin: ₦0 to ₦${desk.specialMaxMarginNgn} per $1.`);
    if (reason.trim().length < 3) return toast.error('Give a reason.');
    setBusy(true);
    try {
      await StorefrontService.setSpecialRate(desk.slug, { marginNgn: n, reason: reason.trim(), ...(until ? { expiresAt: new Date(`${until}T23:59:59+01:00`).toISOString() } : {}) });
      toast.success('Storefront rate set');
      onOpenChange(false);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (reason.trim().length < 3) return toast.error('Give a reason for removing it.');
    setBusy(true);
    try {
      await StorefrontService.removeSpecialRate(desk.slug, reason.trim());
      toast.success('Storefront rate removed');
      onOpenChange(false);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (removing && desk.specialRate) {
    const sr = desk.specialRate;
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove @{desk.slug}'s Storefront rate</DialogTitle>
            <DialogDescription>
              Now: ₦{sr.marginNgn.toLocaleString()} per $1 below Obiex{sr.ngnPerUsdNow != null ? ` (₦${sr.ngnPerUsdNow.toLocaleString()} per $1 right now)` : ''}{sr.expiresAt ? `, until ${new Date(sr.expiresAt).toLocaleDateString('en-GB')}` : ''}{sr.active ? '' : ' (already ended)'}.
              {' '}New sales go back to our rate{general ? ` (₦${general.toLocaleString()} per $1 now)` : ''}. Sales already under way keep the rate they were quoted. Recorded in the desk's history.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Why are you removing it?</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} placeholder="e.g. Volume deal ended" autoFocus />
            <p className="text-xs text-muted-foreground">At least 3 characters.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" className="mr-auto" onClick={() => setRemoving(false)} disabled={busy}>Change it instead</Button>
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
            <Button className="bg-red-600 text-white hover:bg-red-700" onClick={remove} disabled={busy || reason.trim().length < 3}>{busy ? 'Removing…' : 'Remove Storefront rate'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Storefront rate for @{desk.slug}</DialogTitle>
          <DialogDescription>
            This desk's own margin below Obiex's live rate, in place of our normal margin{desk.generalMarginNgn != null ? ` (₦${desk.generalMarginNgn})` : ''}. It moves with Obiex, so it can never pay more than Obiex does. Storefront sales only; the desk's markdown still comes off it. Recorded in the desk's history.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Desk's margin (₦ per $1 below Obiex)</Label>
            <Input type="number" inputMode="decimal" min={0} max={desk.specialMaxMarginNgn} step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} placeholder={desk.generalMarginNgn != null ? String(desk.generalMarginNgn) : '0'} />
            <p className={`text-xs ${rate.trim() !== '' && !valid ? 'text-red-600' : 'text-muted-foreground'}`}>
              {obiex != null
                ? `Obiex pays ₦${obiex.toLocaleString()} now; our normal rate is ₦${general?.toLocaleString() ?? '—'} (₦${desk.generalMarginNgn ?? '—'} margin).`
                : "Obiex's live rate isn't available right now, so a Storefront rate can't be set."}
              {deskRate != null ? ` At this margin the desk gets ₦${deskRate.toLocaleString()} now${desk.markdownNgnPerUsd ? `, customers ₦${(deskRate - desk.markdownNgnPerUsd).toLocaleString()} after the ₦${desk.markdownNgnPerUsd} markdown` : ''}.` : ''}
              {` ₦0 to ₦${desk.specialMaxMarginNgn}.`}
            </p>
          </div>
          <div className="space-y-1.5"><Label>Ends (optional)</Label><Input type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></div>
          <div className="space-y-1.5"><Label>Reason</Label><Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} maxLength={500} placeholder="e.g. Volume deal agreed on 23 Dec" /></div>
        </div>
        <DialogFooter>
          {desk.specialRate ? <Button variant="outline" className="mr-auto text-red-600" onClick={() => { setReason(''); setRemoving(true); }} disabled={busy}>Remove it instead</Button> : null}
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={save} disabled={busy || !valid || obiex == null}>{busy ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AckAlertDialog({ alertId, open, onOpenChange, onDone }: { alertId: string | null; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setNote(''); }, [open]);
  const submit = async () => {
    if (!alertId) return;
    if (note.trim().length < 3) return toast.error('Say what you checked.');
    setBusy(true);
    try {
      await StorefrontService.ackAlert(alertId, note.trim());
      toast.success('Alert acknowledged');
      onOpenChange(false);
      onDone();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Acknowledge alert</DialogTitle>
          <DialogDescription>Record what you checked. It's kept with the alert and in the audit log.</DialogDescription>
        </DialogHeader>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} maxLength={500} placeholder="e.g. Known customer, payslip on file; volume matches their usual pattern." />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button onClick={submit} disabled={busy}>{busy ? 'Saving…' : 'Acknowledge'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
