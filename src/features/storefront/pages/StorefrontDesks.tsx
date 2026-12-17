import { useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import type { Desk, Summary } from '../types/storefront';
import { DeskStatusBadge, Pager, PlatformBanner, RateModeLabel, RiskFlagBadge, SelfRateBadge, Stat } from '../components/shared';
import { FLAG_LABEL, RISK_FLAGS } from '../types/storefront';
import { naira, nairaShort } from '../lib/format';

export function StorefrontDesks() {
  const titleCtx = useContext(DashboardTitleContext);
  const navigate = useNavigate();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [desks, setDesks] = useState<Desk[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({ search: '', rateMode: 'all', status: 'all', selfRate: 'all', flag: 'all' });

  useEffect(() => { titleCtx?.setTitle('Storefront desks'); }, [titleCtx]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, d] = await Promise.all([StorefrontService.summary(), StorefrontService.desks({ ...filters, page, limit: 25 })]);
      setSummary(s);
      setDesks(d.items);
      setTotal(d.total);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load desks'));
    } finally {
      setLoading(false);
    }
  }, [filters, page]);
  useEffect(() => { load(); }, [load]);

  const setFilter = (k: keyof typeof filters) => (v: string) => { setPage(1); setFilters((f) => ({ ...f, [k]: v })); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Storefront desks</h1>
          <p className="text-muted-foreground">ZeusODX customers who buy crypto from their own customers on WhatsApp, through Stella.</p>
        </div>
        <Button onClick={load} disabled={loading} className="flex items-center gap-2"><RefreshCw className="h-4 w-4" />Refresh</Button>
      </div>

      <PlatformBanner summary={summary} />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Desks" value={summary?.desks ?? '—'} note={`${summary?.activeDesks ?? 0} active`} />
        <Stat label="Self rate applications" value={summary?.pendingApplications ?? '—'} note="waiting for a decision" to="/storefront/applications" />
        <Stat label="Sales needing review" value={summary?.needsReview ?? '—'} note="see why" to="/storefront/sales?status=NEEDS_REVIEW" />
        <Stat label="Awaiting owner funds" value={summary?.awaitingFunds ?? '—'} note="see sales" to="/storefront/sales?status=AWAITING_FUNDS" />
        <Stat label="Paid today" value={summary?.todaySales ?? '—'} note={summary?.todayVolumeNgn == null ? 'sales' : nairaShort(summary.todayVolumeNgn)} />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3 pb-4">
          <form className="flex min-w-[240px] flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); setFilter('search')(search.trim()); }}>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search username or business name" />
            <Button type="submit" variant="outline"><Search className="h-4 w-4" /></Button>
          </form>
          <Select value={filters.rateMode} onValueChange={setFilter('rateMode')}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Rate mode" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All rate modes</SelectItem><SelectItem value="ZEUS">ZeusODX rate</SelectItem><SelectItem value="SELF">Self rate</SelectItem></SelectContent>
          </Select>
          <Select value={filters.status} onValueChange={setFilter('status')}>
            <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="active">Active</SelectItem><SelectItem value="paused">Paused</SelectItem><SelectItem value="closed">Closed</SelectItem></SelectContent>
          </Select>
          <Select value={filters.selfRate} onValueChange={setFilter('selfRate')}>
            <SelectTrigger className="w-44"><SelectValue placeholder="Self rate" /></SelectTrigger>
            <SelectContent><SelectItem value="all">Any Self rate status</SelectItem><SelectItem value="PENDING">Pending</SelectItem><SelectItem value="APPROVED">Approved</SelectItem><SelectItem value="REJECTED">Rejected</SelectItem><SelectItem value="NONE">Not applied</SelectItem></SelectContent>
          </Select>
          <Select value={filters.flag} onValueChange={setFilter('flag')}>
            <SelectTrigger className="w-40"><SelectValue placeholder="Risk flag" /></SelectTrigger>
            <SelectContent><SelectItem value="all">Any flag</SelectItem>{RISK_FLAGS.map((f) => <SelectItem key={f} value={f}>{FLAG_LABEL[f]}</SelectItem>)}</SelectContent>
          </Select>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Desk</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>Rate</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Self rate</TableHead>
              <TableHead className="text-right">NGNZ balance</TableHead>
              <TableHead className="text-right">30 days</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {desks.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">{loading ? 'Loading…' : 'No desks match.'}</TableCell></TableRow>
            ) : desks.map((d) => (
              <TableRow key={d.slug} className="cursor-pointer" onClick={() => navigate(`/storefront/desks/${d.slug}`)}>
                <TableCell><div className="font-medium">@{d.slug}</div><div className="text-xs text-muted-foreground">{d.businessName || '—'}</div>{d.riskFlags?.length ? <div className="mt-1 flex flex-wrap gap-1">{d.riskFlags.map((f) => <RiskFlagBadge key={f} flag={f} />)}</div> : null}</TableCell>
                <TableCell><div className="text-sm">{d.owner?.name || '—'}</div><div className="text-xs text-muted-foreground">{d.owner?.email}</div></TableCell>
                <TableCell><RateModeLabel mode={d.rateMode} />{d.rateMode === 'ZEUS' ? <div className="text-xs text-muted-foreground">−₦{d.markdownNgnPerUsd}/$</div> : null}</TableCell>
                <TableCell><DeskStatusBadge status={d.status} /></TableCell>
                <TableCell><SelfRateBadge status={d.selfRate.status} /></TableCell>
                <TableCell className="text-right">{naira(d.owner?.ngnzBalance)}</TableCell>
                <TableCell className="text-right"><div>{nairaShort(d.stats.volume30dNgn)}</div><div className="text-xs text-muted-foreground">{d.stats.sales30d ?? 0} sales</div></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager page={page} limit={25} total={total} onPage={setPage} />
      </Card>
    </div>
  );
}
