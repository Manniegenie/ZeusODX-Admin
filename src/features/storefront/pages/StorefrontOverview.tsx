import { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import type { Overview, SaleStatus, Summary } from '../types/storefront';
import { DeskStatusBadge, PlatformBanner, RateModeLabel, SaleStatusBadge, Stat } from '../components/shared';
import { nairaShort } from '../lib/format';

const PURPLE = 'var(--primary)';
const PERIODS = [7, 30, 90] as const;

/** % change against the previous period of the same length. */
function Delta({ now, before }: { now: number; before: number }) {
  if (!before) return <span className="text-xs text-muted-foreground">{now ? 'new' : '—'}</span>;
  const pct = ((now - before) / before) * 100;
  const tone = pct > 0 ? 'text-green-700 dark:text-green-200' : pct < 0 ? 'text-red-700 dark:text-red-200' : 'text-muted-foreground';
  return <span className={`text-xs font-medium ${tone}`}>{pct > 0 ? '▲' : pct < 0 ? '▼' : ''} {Math.abs(pct).toFixed(1)}% vs previous</span>;
}

const shortDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
const axisNaira = (n: number) => (n >= 1e9 ? `₦${(n / 1e9).toFixed(1)}b` : n >= 1e6 ? `₦${(n / 1e6).toFixed(1)}m` : n >= 1e3 ? `₦${Math.round(n / 1e3)}k` : `₦${n}`);

export function StorefrontOverview() {
  const titleCtx = useContext(DashboardTitleContext);
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [data, setData] = useState<Overview | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [range, setRange] = useState({ from: '', to: '' });
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => { titleCtx?.setTitle('Storefront overview'); }, [titleCtx]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [o, s] = await Promise.all([StorefrontService.overview(days), StorefrontService.summary()]);
      setData(o);
      setSummary(s);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load the overview'));
    } finally {
      setLoading(false);
    }
  }, [days]);
  useEffect(() => { load(); }, [load]);

  const download = async (kind: 'sales' | 'desks') => {
    setExporting(kind);
    try {
      await StorefrontService.download(kind, kind === 'sales' ? { from: range.from || undefined, to: range.to || undefined } : {});
    } catch (err) {
      toast.error(errorMessage(err, 'Export failed'));
    } finally {
      setExporting(null);
    }
  };

  const t = data?.totals;
  const p = data?.previous;
  const kpis = t && p ? [
    { label: 'Trade Volume (NGN)', value: nairaShort(t.volumeNgn), now: t.volumeNgn, before: p.volumeNgn },
    { label: 'ZeusODX profit', value: nairaShort(t.profitNgn ?? 0), now: t.profitNgn ?? 0, before: p.profitNgn ?? 0, hint: t.unpricedTrades ? `${t.unpricedTrades} sale${t.unpricedTrades === 1 ? '' : 's'} without a recorded profit (before 18 Dec, or Obiex gave no price)` : undefined },
    { label: 'Total Trades', value: t.trades.toLocaleString(), now: t.trades, before: p.trades },
    { label: 'ZeusODX fees (Self rate)', value: nairaShort(t.feesNgn), now: t.feesNgn, before: p.feesNgn },
    { label: 'Owner earnings', value: nairaShort(t.earningsNgn), now: t.earningsNgn, before: p.earningsNgn },
    { label: 'Active desks', value: t.activeDesks.toLocaleString(), now: t.activeDesks, before: p.activeDesks },
    { label: 'Customers who sold', value: t.customers.toLocaleString(), now: t.customers, before: p.customers },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Storefront overview</h1>
          <p className="text-muted-foreground">Paid sales across every desk, last {days} days.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border">
            {PERIODS.map((d) => (
              <button key={d} type="button" onClick={() => setDays(d)} className={`px-3 py-1.5 text-sm ${d === days ? 'bg-primary text-primary-foreground' : 'hover:bg-primary/10'}`}>{d}d</button>
            ))}
          </div>
          <Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" /></Button>
        </div>
      </div>

      <PlatformBanner summary={summary} />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {kpis.map((k) => (
          <Stat key={k.label} label={k.label} value={k.value} note={<><Delta now={k.now} before={k.before} />{'hint' in k && k.hint ? <div className="text-xs text-muted-foreground mt-1">{k.hint}</div> : null}</>} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <div className="mb-3 font-semibold">Trade Volume (NGN) per day</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.series || []}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis stroke="var(--muted-foreground)" dataKey="day" tickFormatter={shortDay} fontSize={12} minTickGap={24} />
                <YAxis stroke="var(--muted-foreground)" tickFormatter={axisNaira} fontSize={12} width={64} />
                <Tooltip contentStyle={{ background: 'var(--popover)', borderColor: 'var(--border)', color: 'var(--popover-foreground)' }} cursor={{ fill: 'var(--primary)', fillOpacity: 0.08 }} formatter={(v: number) => nairaShort(v)} labelFormatter={shortDay} />
                <Area type="monotone" dataKey="volumeNgn" name="Volume" stroke={PURPLE} fill={PURPLE} fillOpacity={0.12} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-3 font-semibold">Trades per day</div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.series || []}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis stroke="var(--muted-foreground)" dataKey="day" tickFormatter={shortDay} fontSize={12} minTickGap={24} />
                <YAxis stroke="var(--muted-foreground)" allowDecimals={false} fontSize={12} width={36} />
                <Tooltip contentStyle={{ background: 'var(--popover)', borderColor: 'var(--border)', color: 'var(--popover-foreground)' }} cursor={{ fill: 'var(--primary)', fillOpacity: 0.08 }} labelFormatter={shortDay} />
                <Bar isAnimationActive={false} dataKey="trades" name="Trades" fill={PURPLE} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="space-y-3 p-5">
          <div className="font-semibold">By coin</div>
          {(data?.byCoin || []).length === 0 ? <p className="text-sm text-muted-foreground">No paid sales.</p> : data!.byCoin.map((c) => {
            const share = t?.volumeNgn ? (c.volumeNgn / t.volumeNgn) * 100 : 0;
            return (
              <div key={c.coin} className="space-y-1">
                <div className="flex justify-between text-sm"><span className="font-medium">{c.coin}</span><span>{nairaShort(c.volumeNgn)} · {c.trades}</span></div>
                <div className="h-1.5 rounded bg-primary/15"><div className="h-1.5 rounded" style={{ width: `${share}%`, background: PURPLE }} /></div>
              </div>
            );
          })}
        </Card>
        <Card className="space-y-3 p-5">
          <div className="font-semibold">By rate mode</div>
          {(data?.byMode || []).map((m) => (
            <div key={m.rateMode} className="flex items-start justify-between text-sm">
              <RateModeLabel mode={m.rateMode} />
              <div className="text-right"><div className="font-medium">{nairaShort(m.volumeNgn)}</div><div className="text-xs text-muted-foreground">{m.trades} trades · fees {nairaShort(m.feesNgn)} · profit {nairaShort(m.profitNgn ?? 0)}</div></div>
            </div>
          ))}
          <div className="border-t pt-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">New desks</span><span className="font-medium">{data?.newDesks ?? '—'}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">New customers</span><span className="font-medium">{data?.newCustomers ?? '—'}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Deposits needing review</span><span className="font-medium">{data ? `${(data.reviewRate * 100).toFixed(1)}% of ${data.deposits}` : '—'}</span></div>
          </div>
        </Card>
        <Card className="space-y-2 p-5">
          <div className="font-semibold">Sales opened, by status</div>
          {data && Object.keys(data.byStatus).length ? Object.entries(data.byStatus).sort((a, b) => (b[1] || 0) - (a[1] || 0)).map(([status, n]) => (
            <Link key={status} to={`/storefront/sales?status=${status}`} className="flex items-center justify-between rounded px-1 py-0.5 hover:bg-primary/10">
              <SaleStatusBadge status={status as SaleStatus} /><span className="text-sm font-medium">{n}</span>
            </Link>
          )) : <p className="text-sm text-muted-foreground">No sales opened.</p>}
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-3 font-semibold">Top desks</div>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Desk</TableHead><TableHead>Rate</TableHead><TableHead>Status</TableHead><TableHead className="text-right">Trades</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Fees</TableHead><TableHead className="text-right">Owner earnings</TableHead><TableHead className="text-right">ZeusODX profit</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {(data?.topDesks || []).length === 0 ? (
              <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">{loading ? 'Loading…' : 'No paid sales in this period.'}</TableCell></TableRow>
            ) : data!.topDesks.map((d) => (
              <TableRow key={d.slug}>
                <TableCell><Link to={`/storefront/desks/${d.slug}`} className="font-medium hover:underline">@{d.slug}</Link><div className="text-xs text-muted-foreground">{d.businessName || '—'}</div></TableCell>
                <TableCell><RateModeLabel mode={d.rateMode} /></TableCell>
                <TableCell>{d.status ? <DeskStatusBadge status={d.status} /> : '—'}</TableCell>
                <TableCell className="text-right">{d.trades}</TableCell>
                <TableCell className="text-right">{nairaShort(d.volumeNgn)}</TableCell>
                <TableCell className="text-right">{nairaShort(d.feesNgn)}</TableCell>
                <TableCell className="text-right">{nairaShort(d.earningsNgn)}</TableCell>
                <TableCell className="text-right">{nairaShort(d.profitNgn ?? 0)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="space-y-4 p-5">
        <div className="font-semibold">Exports</div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5"><Label>From</Label><Input type="date" value={range.from} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))} /></div>
          <div className="space-y-1.5"><Label>To</Label><Input type="date" value={range.to} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))} /></div>
          <Button onClick={() => download('sales')} disabled={!!exporting} className="flex items-center gap-2"><Download className="h-4 w-4" />{exporting === 'sales' ? 'Exporting…' : 'Sales CSV'}</Button>
          <Button variant="outline" onClick={() => download('desks')} disabled={!!exporting} className="flex items-center gap-2"><Download className="h-4 w-4" />{exporting === 'desks' ? 'Exporting…' : 'Desks CSV'}</Button>
        </div>
        <p className="text-xs text-muted-foreground">Dates are Lagos time. Leave them blank for all sales (up to 50,000 rows). Every export is recorded in the audit log.</p>
      </Card>
    </div>
  );
}
