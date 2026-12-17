import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Ban, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import { ALERT_LABEL, type CustomerProfile, type Lookup } from '../types/storefront';
import { SaleStatusBadge } from '../components/shared';
import { naira, nairaShort, phone, when, useIsSuperAdmin } from '../lib/format';
import { SaleDialog } from '../components/dialogs';
import { BlockDialog } from './StorefrontCompliance';

function Profile({ p, onSale, onBlock }: { p: CustomerProfile; onSale: (ref: string) => void; onBlock: (waId: string) => void }) {
  const isSuper = useIsSuperAdmin();
  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xl font-bold">{phone(p.waId)}</div>
          <div className="text-sm text-muted-foreground">
            {p.totals.desks} desk{p.totals.desks === 1 ? '' : 's'} · {p.totals.completed} paid of {p.totals.trades} sales · {nairaShort(p.totals.volumeNgn)} received
          </div>
        </div>
        {p.blocked ? (
          <div className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 px-3 py-2 text-sm text-red-900 dark:text-red-200">
            <div className="font-semibold">Blocked</div>
            <div>{p.blocked.reason}</div>
            <div className="text-xs">{p.blocked.by} · {when(p.blocked.at)}</div>
          </div>
        ) : isSuper ? (
          <Button variant="destructive" onClick={() => onBlock(p.waId)} className="flex items-center gap-2"><Ban className="h-4 w-4" />Block number</Button>
        ) : null}
      </div>

      {p.alerts.length ? (
        <div className="rounded-md border border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950 p-3 text-sm text-yellow-900 dark:text-yellow-200">
          {p.alerts.map((a) => (
            <div key={a._id}>{ALERT_LABEL[a.type]}: {a.detail} · {a.orderReference} · {a.status === 'OPEN' ? 'open' : `acknowledged by ${a.ackBy}`}</div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {p.records.map((r) => (
          <div key={r.desk || 'x'} className="space-y-2 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <Link to={`/storefront/desks/${r.desk}`} className="font-semibold hover:underline">@{r.desk}</Link>
              <span className="text-xs text-muted-foreground">since {when(r.firstSeenAt)}</span>
            </div>
            <div className="text-sm">
              {r.displayName ? <span className="font-medium">{r.displayName} · </span> : null}
              {r.email ? <span>{r.email} · </span> : null}
              {r.stats.completed} paid · {nairaShort(r.stats.volumeNgn)} · last trade {when(r.lastTradeAt)}
            </div>
            {r.accounts.length ? (
              <div className="text-sm"><span className="text-muted-foreground">Accounts: </span>{r.accounts.map((a) => `${a.bankName} ${a.accountNumber} (${a.accountName})`).join('; ')}</div>
            ) : null}
            {r.addresses.length ? (
              <div className="space-y-0.5 text-xs">
                {r.addresses.map((a) => <div key={a.address} className="font-mono">{a.coin}/{a.network} {a.address}</div>)}
              </div>
            ) : null}
            {r.tags.length || r.note ? <div className="text-xs text-muted-foreground">Owner's tags: {r.tags.join(', ') || '—'}{r.note ? ` · note: ${r.note}` : ''}</div> : null}
          </div>
        ))}
      </div>

      {p.recentSales.length ? (
        <Table>
          <TableHeader><TableRow><TableHead>Reference</TableHead><TableHead>Desk</TableHead><TableHead>Coin</TableHead><TableHead className="text-right">Paid</TableHead><TableHead>Status</TableHead><TableHead>When</TableHead></TableRow></TableHeader>
          <TableBody>
            {p.recentSales.map((s) => (
              <TableRow key={s.reference} className="cursor-pointer" onClick={() => onSale(s.reference)}>
                <TableCell className="font-mono text-xs">{s.reference}</TableCell>
                <TableCell>@{s.desk}</TableCell>
                <TableCell>{s.amount ?? '—'} {s.coin}</TableCell>
                <TableCell className="text-right">{naira(s.naira)}</TableCell>
                <TableCell><SaleStatusBadge status={s.status} /></TableCell>
                <TableCell className="text-xs">{when(s.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </Card>
  );
}

export function CustomerLookup() {
  const titleCtx = useContext(DashboardTitleContext);
  const isSuper = useIsSuperAdmin();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const [result, setResult] = useState<Lookup | null>(null);
  const [loading, setLoading] = useState(false);
  const [saleRef, setSaleRef] = useState<string | null>(null);
  const [block, setBlock] = useState<{ kind: 'WHATSAPP' | 'BANK_ACCOUNT'; value: string } | null>(null);

  useEffect(() => { titleCtx?.setTitle('Customer lookup'); }, [titleCtx]);

  const run = useCallback(async (query: string) => {
    if (query.trim().length < 4) return;
    setLoading(true);
    try {
      setResult(await StorefrontService.lookup(query.trim()));
    } catch (err) {
      toast.error(errorMessage(err, 'Lookup failed'));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { const initial = params.get('q'); if (initial) run(initial); }, [params, run]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Customer lookup</h1>
        <p className="text-muted-foreground">One customer across every desk: by WhatsApp number, bank account number or deposit address.</p>
      </div>

      <Card className="p-4">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setParams({ q: q.trim() }); run(q); }}>
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="2348012345678, 08012345678, 0123456789 or a deposit address" />
          <Button type="submit" disabled={loading} className="flex items-center gap-2"><Search className="h-4 w-4" />{loading ? 'Searching…' : 'Search'}</Button>
        </form>
      </Card>

      {result ? (
        <>
          {result.address ? (
            <Card className="p-4 text-sm">
              <span className="font-semibold">Deposit address</span> <span className="font-mono">{result.address.address}</span> · {result.address.coin} on {result.address.network} ·
              issued at <Link className="hover:underline" to={`/storefront/desks/${result.address.desk}`}>@{result.address.desk}</Link> to {phone(result.address.waId)} on {when(result.address.createdAt)}
            </Card>
          ) : null}
          {result.account ? (
            <Card className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <div>
                <span className="font-semibold">Account {result.account.accountNumber}</span>
                {result.account.bankName ? ` · ${result.account.bankName}` : ''}{result.account.accountName ? ` · ${result.account.accountName}` : ''}
                <div className="text-muted-foreground">Saved by {result.account.holders.length} customer record{result.account.holders.length === 1 ? '' : 's'}</div>
              </div>
              {result.account.blocked ? (
                <span className="text-red-700 dark:text-red-200">Blocked: {result.account.blocked.reason}</span>
              ) : isSuper ? (
                <Button variant="destructive" size="sm" onClick={() => setBlock({ kind: 'BANK_ACCOUNT', value: result.account!.accountNumber })}>Block account</Button>
              ) : null}
            </Card>
          ) : null}
          {result.profiles.length === 0 ? (
            <p className="text-sm text-muted-foreground">No storefront customer matches “{result.query}”.</p>
          ) : result.profiles.map((p) => <Profile key={p.waId} p={p} onSale={setSaleRef} onBlock={(waId) => setBlock({ kind: 'WHATSAPP', value: waId })} />)}
        </>
      ) : null}

      <SaleDialog reference={saleRef} open={!!saleRef} onOpenChange={(o) => !o && setSaleRef(null)} onChanged={() => run(q)} />
      <BlockDialog preset={block} open={!!block} onOpenChange={(o) => !o && setBlock(null)} onDone={() => run(q)} />
    </div>
  );
}
