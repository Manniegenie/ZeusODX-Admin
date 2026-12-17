import { useCallback, useContext, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import type { Sale, SaleStatus } from '../types/storefront';
import { Pager, SaleStatusBadge } from '../components/shared';
import { naira, phone, when } from '../lib/format';
import { SaleDialog } from '../components/dialogs';

const STATUSES: { value: SaleStatus; label: string }[] = [
  { value: 'NEEDS_REVIEW', label: 'Needs review' },
  { value: 'AWAITING_FUNDS', label: 'Awaiting owner funds' },
  { value: 'AWAITING_ACCOUNT', label: 'Awaiting customer account' },
  { value: 'AWAITING_DEPOSIT', label: 'Awaiting deposit' },
  { value: 'SELLING', label: 'Selling' },
  { value: 'PAYING', label: 'Paying' },
  { value: 'PAID', label: 'Paid' },
  { value: 'RESOLVED', label: 'Resolved' },
];

export function StorefrontSales() {
  const titleCtx = useContext(DashboardTitleContext);
  const [params, setParams] = useSearchParams();
  const status = (params.get('status') || 'all') as SaleStatus | 'all';
  const slug = params.get('slug') || '';
  const search = params.get('search') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [term, setTerm] = useState(search);
  const [sales, setSales] = useState<Sale[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => { titleCtx?.setTitle('Storefront sales'); }, [titleCtx]);

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) { if (v && v !== 'all') next.set(k, v); else next.delete(k); }
    if (!('page' in changes)) next.delete('page');
    setParams(next);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await StorefrontService.sales({ status, slug, search, page, limit: 25 });
      setSales(r.items);
      setTotal(r.total);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load sales'));
    } finally {
      setLoading(false);
    }
  }, [status, slug, search, page]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Storefront sales</h1>
          <p className="text-muted-foreground">Customers selling crypto to desks on Stella{slug ? ` · @${slug}` : ''}.</p>
        </div>
        <Button onClick={load} disabled={loading} className="flex items-center gap-2"><RefreshCw className="h-4 w-4" />Refresh</Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3 pb-4">
          <form className="flex min-w-[240px] flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); update({ search: term.trim() }); }}>
            <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Reference or customer WhatsApp number" />
            <Button type="submit" variant="outline"><Search className="h-4 w-4" /></Button>
          </form>
          <Input className="w-44" defaultValue={slug} placeholder="Desk username" onKeyDown={(e) => { if (e.key === 'Enter') update({ slug: (e.target as HTMLInputElement).value.trim().replace(/^@/, '') }); }} />
          <Select value={status} onValueChange={(v) => update({ status: v })}>
            <SelectTrigger className="w-56"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reference</TableHead>
              <TableHead>Desk</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Coin</TableHead>
              <TableHead className="text-right">Customer gets</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Opened</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sales.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">{loading ? 'Loading…' : 'No sales match.'}</TableCell></TableRow>
            ) : sales.map((s) => (
              <TableRow key={s.reference} className="cursor-pointer" onClick={() => setOpen(s.reference)}>
                <TableCell className="font-mono text-xs">{s.reference}</TableCell>
                <TableCell>@{s.desk}<div className="text-xs text-muted-foreground">{s.rateMode === 'SELF' ? 'Self rate' : 'ZeusODX rate'}</div></TableCell>
                <TableCell>{phone(s.whatsapp)}</TableCell>
                <TableCell>{s.amount ?? '—'} {s.coin}<div className="text-xs text-muted-foreground">{s.network}</div></TableCell>
                <TableCell className="text-right">{naira(s.naira)}</TableCell>
                <TableCell><SaleStatusBadge status={s.status} />{s.reviewReason && s.status === 'NEEDS_REVIEW' ? <div className="mt-1 max-w-[220px] truncate text-xs text-red-700 dark:text-red-200" title={s.reviewReason}>{s.reviewReason}</div> : null}</TableCell>
                <TableCell className="text-xs">{when(s.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager page={page} limit={25} total={total} onPage={(p) => update({ page: String(p) })} />
      </Card>

      <SaleDialog reference={open} open={!!open} onOpenChange={(o) => !o && setOpen(null)} onChanged={load} />
    </div>
  );
}
