import { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import { TICKET_KIND_LABEL, type Ticket, type TicketDetail, type TicketFacts, type TicketKind } from '../types/storefront';
import { Pager, SaleStatusBadge } from '../components/shared';
import { naira, phone, when } from '../lib/format';

const ago = (d: string) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d`;
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right">{children ?? '—'}</span>
    </div>
  );
}

/** The sale's figures: as they were when the ticket was raised, or as they are now. */
function Facts({ f }: { f: TicketFacts }) {
  return (
    <div className="divide-y">
      <Row label="Status"><SaleStatusBadge status={f.status} /></Row>
      <Row label="Sold">{f.amount !== null ? `${f.amount} ${f.coin}` : null}</Row>
      <Row label="Rate">{f.ngnPerCoin ? `${naira(f.ngnPerCoin)} per ${f.coin}` : null}</Row>
      <Row label="Naira">{f.naira !== null ? naira(f.naira) : null}</Row>
      {f.transferFeeNgn ? <Row label="Transfer fees">{naira(f.transferFeeNgn)}</Row> : null}
      <Row label="Pay to">{f.payTo}</Row>
      {f.depositHash ? <Row label="Deposit hash"><span className="break-all font-mono text-xs">{f.depositHash}</span></Row> : null}
      {f.depositConfirmedAt ? <Row label="Deposit confirmed">{when(f.depositConfirmedAt)}</Row> : null}
      {f.paidAt ? <Row label="Paid">{when(f.paidAt)}</Row> : null}
      {f.reviewReason ? <Row label="Review reason">{f.reviewReason}</Row> : null}
    </div>
  );
}

function TicketDialog({ reference, open, onOpenChange, onChanged }: { reference: string | null; open: boolean; onOpenChange: (o: boolean) => void; onChanged: () => void }) {
  const [t, setT] = useState<TicketDetail | null>(null);
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    if (!reference) return;
    StorefrontService.ticket(reference).then(setT).catch((err) => toast.error(errorMessage(err)));
  }, [reference]);
  useEffect(() => {
    if (!open) return;
    setT(null);
    setMessage('');
    setNote('');
    load();
  }, [open, load]);

  const reply = async () => {
    if (!t || message.trim().length < 3) return toast.error('Write the message to the customer.');
    setBusy(true);
    try {
      await StorefrontService.replyTicket(t.reference, message.trim());
      toast.success('Sent through Stella');
      setMessage('');
      load();
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resolve = async () => {
    if (!t || note.trim().length < 3) return toast.error('Say what was found and done.');
    setBusy(true);
    try {
      await StorefrontService.resolveTicket(t.reference, note.trim(), message.trim() || undefined);
      toast.success(message.trim() ? 'Resolved, and the customer was told' : 'Resolved');
      onOpenChange(false);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const sale = t?.sale;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t ? `${TICKET_KIND_LABEL[t.kind]} · ${t.reference}` : 'Ticket'}</DialogTitle>
          <DialogDescription>
            {t ? <>
              <Link to={`/storefront/lookup?q=${t.whatsapp}`} className="hover:underline">{phone(t.whatsapp)}</Link>
              {' at '}<Link to={`/storefront/desks/${t.desk}`} className="hover:underline">@{t.desk}</Link>
              {t.deskStatus && t.deskStatus !== 'active' ? ` (${t.deskStatus})` : ''} · opened {when(t.createdAt)}
            </> : 'Loading…'}
          </DialogDescription>
        </DialogHeader>
        {t ? (
          <div className="space-y-5">
            <section className="space-y-2">
              <h3 className="text-sm font-semibold">What the customer said</h3>
              {t.said.map((s) => (
                <div key={s.at} className="rounded-md border p-3 text-sm">
                  <div>{s.text}</div>
                  <div className="pt-1 text-xs text-muted-foreground">{when(s.at)}</div>
                </div>
              ))}
              {t.details.txHash || t.details.amount || t.details.expectedNgn ? (
                <div className="divide-y rounded-md border px-3">
                  {t.details.txHash ? <Row label="Transaction hash"><span className="break-all font-mono text-xs">{t.details.txHash}</span></Row> : null}
                  {t.details.amount ? <Row label="Says they sent">{`${t.details.amount} ${t.details.coin || ''}`}</Row> : null}
                  {t.details.expectedNgn ? <Row label="Expected">{naira(t.details.expectedNgn)}</Row> : null}
                </div>
              ) : null}
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Sale when raised</h3>
                {t.facts ? <Card className="px-3 py-1"><Facts f={t.facts} /></Card> : <p className="text-sm text-muted-foreground">No sale was found for this report.</p>}
              </section>
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Sale now{sale ? <> · <span className="font-mono">{sale.reference}</span></> : null}</h3>
                {sale ? (
                  <Card className="divide-y px-3 py-1">
                    <Row label="Status"><SaleStatusBadge status={sale.status} /></Row>
                    <Row label="Naira">{sale.naira !== null ? naira(sale.naira) : null}</Row>
                    <Row label="Pay to">{sale.payTo}</Row>
                    {sale.paidAt ? <Row label="Paid">{when(sale.paidAt)}</Row> : null}
                    {sale.reviewReason ? <Row label="Review reason">{sale.reviewReason}</Row> : null}
                    {sale.payoutUncertain ? <Row label="Payout">Sent, result unknown: check Obiex before paying again</Row> : null}
                    <div className="py-2 text-xs"><Link to={`/storefront/sales?search=${sale.reference}`} className="font-medium underline">Open in Sales</Link></div>
                  </Card>
                ) : <p className="text-sm text-muted-foreground">—</p>}
              </section>
            </div>

            {sale?.payouts?.length ? (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Bank transfers</h3>
                <Table>
                  <TableHeader><TableRow><TableHead>To</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Result</TableHead><TableHead>Bank</TableHead><TableHead>Obiex id / key</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {sale.payouts.map((p) => (
                      <TableRow key={p.idempotencyKey}>
                        <TableCell className="text-sm">{p.bankName} ••{p.accountNumber.slice(-4)}<div className="text-xs text-muted-foreground">{p.accountName}</div></TableCell>
                        <TableCell className="text-right">{naira(p.amountNgn)}</TableCell>
                        <TableCell className="text-sm">{p.outcome || (p.requestedAt ? 'Sent' : 'Not sent')}{p.error ? <div className="text-xs text-muted-foreground">{p.error}</div> : null}</TableCell>
                        <TableCell className="text-sm">{p.bankStatus || '—'}</TableCell>
                        <TableCell className="font-mono text-xs">{p.providerId || '—'}<div className="text-muted-foreground">{p.idempotencyKey}</div></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>
            ) : null}

            {t.replies.length ? (
              <section className="space-y-2">
                <h3 className="text-sm font-semibold">Sent to the customer</h3>
                {t.replies.map((r) => (
                  <div key={r.at} className="rounded-md border p-3 text-sm">
                    <div>{r.text}</div>
                    <div className="pt-1 text-xs text-muted-foreground">{r.by}, {when(r.at)}</div>
                  </div>
                ))}
              </section>
            ) : null}

            {t.otherTickets.length ? (
              <p className="text-xs text-muted-foreground">
                Other tickets from this number: {t.otherTickets.map((o) => `${o.reference} (${TICKET_KIND_LABEL[o.kind]}, ${o.status.toLowerCase()})`).join(', ')}
              </p>
            ) : null}

            {t.status === 'RESOLVED' && t.resolution ? (
              <Card className="space-y-1 p-3 text-sm">
                <div className="font-semibold">Resolved</div>
                <div>{t.resolution.note}</div>
                <div className="text-xs text-muted-foreground">{t.resolution.by}, {when(t.resolution.at)}</div>
              </Card>
            ) : (
              <section className="space-y-3">
                <div className="space-y-1.5">
                  <Label>Message to the customer (optional)</Label>
                  <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={1000} placeholder="Sent by Stella in their chat, starting “About SFS-…:”. More than 24 hours after they last wrote, they get the “update on your sale” template and see this when they reply." />
                  <p className="text-xs text-muted-foreground">Keep to the sale itself. Don't discuss the desk.</p>
                </div>
                <div className="space-y-1.5">
                  <Label>Resolution note (for the team)</Label>
                  <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="e.g. Bank confirmed the transfer; gave the customer the session ID" />
                </div>
              </section>
            )}
          </div>
        ) : null}
        {t && t.status === 'OPEN' ? (
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={reply} disabled={busy || message.trim().length < 3}>Send message only</Button>
            <Button onClick={resolve} disabled={busy}>{busy ? 'Saving…' : message.trim() ? 'Send and resolve' : 'Resolve'}</Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function StorefrontSupport() {
  const titleCtx = useContext(DashboardTitleContext);
  const [status, setStatus] = useState<'OPEN' | 'RESOLVED' | 'all'>('OPEN');
  const [kind, setKind] = useState<TicketKind | 'all'>('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [opened, setOpened] = useState<string | null>(null);
  useEffect(() => { titleCtx?.setTitle('Storefront support'); }, [titleCtx]);

  const load = useCallback(() => {
    StorefrontService.tickets({ status, kind, page, ...(query.startsWith('@') ? { slug: query.slice(1).toLowerCase() } : { search: query }) }).then((r) => { setRows(r.items); setTotal(r.total); }).catch((err) => toast.error(errorMessage(err)));
  }, [status, kind, query, page]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Support</h1>
          <p className="text-muted-foreground">Problems desk customers raised with Stella about their sale: payouts, amounts, deposits. Complaints about a desk itself are here too: filter by “Complaint about the desk” and search @desk to see one desk's.</p>
        </div>
        <Button variant="outline" onClick={load}><RefreshCw className="h-4 w-4" /></Button>
      </div>
      <Card className="p-4">
        <div className="flex flex-wrap gap-3 pb-4">
          <Select value={status} onValueChange={(v) => { setPage(1); setStatus(v as typeof status); }}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="OPEN">Open</SelectItem><SelectItem value="RESOLVED">Resolved</SelectItem><SelectItem value="all">All</SelectItem></SelectContent>
          </Select>
          <Select value={kind} onValueChange={(v) => { setPage(1); setKind(v as typeof kind); }}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All problems</SelectItem>{(Object.keys(TICKET_KIND_LABEL) as TicketKind[]).map((k) => <SelectItem key={k} value={k}>{TICKET_KIND_LABEL[k]}</SelectItem>)}</SelectContent>
          </Select>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()); }}>
            <Input className="w-64" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Ticket, sale, number or @desk" />
            <Button type="submit" variant="outline">Search</Button>
          </form>
        </div>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Opened</TableHead><TableHead>Problem</TableHead><TableHead>Desk</TableHead><TableHead>Customer</TableHead><TableHead>Sale</TableHead><TableHead>Latest from the customer</TableHead><TableHead /></TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No tickets.</TableCell></TableRow> : rows.map((t) => (
              <TableRow key={t.reference} className="cursor-pointer" onClick={() => setOpened(t.reference)}>
                <TableCell className="whitespace-nowrap text-xs">{when(t.createdAt)}{t.status === 'OPEN' ? <div className="text-muted-foreground">{ago(t.createdAt)} open</div> : null}</TableCell>
                <TableCell className="text-sm font-medium">{TICKET_KIND_LABEL[t.kind]}<div className="font-mono text-xs text-muted-foreground">{t.reference}</div></TableCell>
                <TableCell className="text-sm">@{t.desk}</TableCell>
                <TableCell className="text-sm">{phone(t.whatsapp)}</TableCell>
                <TableCell className="text-sm">{t.facts ? <SaleStatusBadge status={t.facts.status} /> : '—'}<div className="font-mono text-xs text-muted-foreground">{t.saleReference || ''}</div></TableCell>
                <TableCell className="max-w-xs truncate text-sm">{t.said.at(-1)?.text}{t.said.length > 1 ? <span className="text-xs text-muted-foreground"> ({t.said.length} times)</span> : null}</TableCell>
                <TableCell className="text-right"><Button size="sm" variant="outline">Open</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager page={page} limit={25} total={total} onPage={setPage} />
      </Card>
      <TicketDialog reference={opened} open={!!opened} onOpenChange={(o) => !o && setOpened(null)} onChanged={load} />
    </div>
  );
}
