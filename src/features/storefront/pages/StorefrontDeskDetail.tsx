import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgePercent, Mail, Pencil, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import { ALERT_LABEL, FLAG_LABEL, RISK_FLAGS, type AuditEntry, type DeskCustomer, type DeskDetail, type RiskFlag } from '../types/storefront';
import { ChecksList, DeskStatusBadge, Pager, RateModeLabel, RiskFlagBadge, SaleStatusBadge, SelfRateBadge } from '../components/shared';
import { naira, nairaShort, phone, when, useIsSuperAdmin } from '../lib/format';
import { describeAudit } from '../lib/audit';
import { AckAlertDialog, ApproveDialog, EditDeskDialog, MessageOwnerDialog, RejectDialog, SaleDialog, SpecialRateDialog } from '../components/dialogs';

function DeskCustomers({ slug }: { slug: string }) {
  const [rows, setRows] = useState<DeskCustomer[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    StorefrontService.deskCustomers(slug, { search: query, page, limit: 25 })
      .then((r) => { setRows(r.items); setTotal(r.total); })
      .catch((err) => toast.error(errorMessage(err)));
  }, [slug, query, page]);
  return (
    <Card className="p-5">
      <form className="mb-4 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setQuery(search.trim()); }}>
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search number or WhatsApp name" />
        <Button type="submit" variant="outline">Search</Button>
      </form>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Customer</TableHead><TableHead className="text-right">Trades</TableHead><TableHead className="text-right">Paid</TableHead><TableHead className="text-right">Volume</TableHead><TableHead>Last trade</TableHead><TableHead>First seen</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No customers.</TableCell></TableRow> : rows.map((c) => (
            <TableRow key={c.waId}>
              <TableCell><Link to={`/storefront/lookup?q=${c.waId}`} className="font-medium hover:underline">{phone(c.waId)}</Link><div className="text-xs text-muted-foreground">{c.displayName || '—'}{c.email ? ` · ${c.email}` : ''}{c.tags.length ? ` · ${c.tags.join(', ')}` : ''}</div></TableCell>
              <TableCell className="text-right">{c.trades}</TableCell>
              <TableCell className="text-right">{c.completed}</TableCell>
              <TableCell className="text-right">{nairaShort(c.volumeNgn)}</TableCell>
              <TableCell className="text-xs">{when(c.lastTradeAt)}</TableCell>
              <TableCell className="text-xs">{when(c.firstSeenAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager page={page} limit={25} total={total} onPage={setPage} />
    </Card>
  );
}

function DeskHistory({ slug, version }: { slug: string; version: number }) {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  useEffect(() => {
    StorefrontService.deskHistory(slug, page).then((r) => { setRows(r.items); setTotal(r.total); }).catch((err) => toast.error(errorMessage(err)));
  }, [slug, page, version]);
  return (
    <Card className="p-5">
      <Table>
        <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Who</TableHead><TableHead>What</TableHead><TableHead>Reason</TableHead></TableRow></TableHeader>
        <TableBody>
          {rows.length === 0 ? <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No admin changes yet.</TableCell></TableRow> : rows.map((e) => (
            <TableRow key={e._id}>
              <TableCell className="whitespace-nowrap text-xs">{when(e.createdAt)}</TableCell>
              <TableCell className="text-sm">{e.by}</TableCell>
              <TableCell className="text-sm">{describeAudit(e)}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{e.reason || '—'}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager page={page} limit={25} total={total} onPage={setPage} />
    </Card>
  );
}

export function StorefrontDeskDetail() {
  const { slug = '' } = useParams();
  const titleCtx = useContext(DashboardTitleContext);
  const isSuper = useIsSuperAdmin();
  const [desk, setDesk] = useState<DeskDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [rechecking, setRechecking] = useState(false);
  const [dialog, setDialog] = useState<'edit' | 'approve' | 'reject' | 'message' | 'special' | 'specialRemove' | null>(null);
  const [saleRef, setSaleRef] = useState<string | null>(null);
  const [ackId, setAckId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [version, setVersion] = useState(0); // reloads the history tab after a change

  useEffect(() => { titleCtx?.setTitle(`@${slug}`); }, [titleCtx, slug]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDesk(await StorefrontService.desk(slug));
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load the desk'));
    } finally {
      setLoading(false);
    }
  }, [slug]);
  useEffect(() => { load(); }, [load]);

  const recheck = async () => {
    setRechecking(true);
    try {
      await StorefrontService.recheck(slug);
      toast.success('Checks run again');
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRechecking(false);
    }
  };

  const toggleFlag = async (flag: RiskFlag) => {
    if (!desk) return;
    const next = desk.riskFlags.includes(flag) ? desk.riskFlags.filter((f) => f !== flag) : [...desk.riskFlags, flag];
    try {
      const flags = await StorefrontService.setFlags(slug, next);
      setDesk({ ...desk, riskFlags: flags });
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const addNote = async () => {
    if (!desk || note.trim().length < 2) return;
    setSavingNote(true);
    try {
      setDesk({ ...desk, notes: await StorefrontService.addNote(slug, note.trim()) });
      setNote('');
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingNote(false);
    }
  };

  const deleteNote = async (id: string) => {
    if (!desk || !window.confirm('Delete this note?')) return;
    try {
      setDesk({ ...desk, notes: await StorefrontService.deleteNote(slug, id) });
      setVersion((v) => v + 1);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (!desk) return <div className="p-6 text-muted-foreground">{loading ? 'Loading…' : 'Desk not found.'}</div>;
  const app = desk.selfRateApplication;
  const sr = desk.selfRate;

  const info = (label: string, value: React.ReactNode) => (
    <div><div className="text-xs text-muted-foreground">{label}</div><div className="text-sm font-medium">{value}</div></div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/storefront" className="text-muted-foreground hover:text-foreground"><ArrowLeft className="h-5 w-5" /></Link>
          <div>
            <h1 className="flex flex-wrap items-center gap-3 text-xl font-semibold">
              @{desk.slug} <DeskStatusBadge status={desk.status} />
              {desk.riskFlags.map((f) => <RiskFlagBadge key={f} flag={f} />)}
            </h1>
            <p className="text-muted-foreground">{desk.businessName || 'No business name'} · opened {when(desk.createdAt)}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={load} disabled={loading}><RefreshCw className="h-4 w-4" /></Button>
          {isSuper && desk.rateMode === 'ZEUS' ? <Button variant="outline" onClick={() => setDialog('special')} className="flex items-center gap-2"><BadgePercent className="h-4 w-4" />{desk.specialRate?.active ? 'Change Storefront rate' : 'Set Storefront rate'}</Button> : null}
          {isSuper && desk.rateMode === 'ZEUS' && desk.specialRate ? <Button variant="outline" onClick={() => setDialog('specialRemove')} className="text-red-600">Remove Storefront rate</Button> : null}
          {isSuper ? <Button variant="outline" onClick={() => setDialog('message')} className="flex items-center gap-2"><Mail className="h-4 w-4" />Message owner</Button> : null}
          {isSuper ? <Button onClick={() => setDialog('edit')} className="flex items-center gap-2"><Pencil className="h-4 w-4" />Edit desk</Button> : null}
        </div>
      </div>

      {desk.status !== 'active' ? (
        <div className={`rounded-lg border px-4 py-3 text-sm ${desk.status === 'closed' ? 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-800' : 'border-yellow-200 dark:border-yellow-800 bg-yellow-50 dark:bg-yellow-950 text-yellow-900 dark:text-yellow-200'}`}>
          <span className="font-medium">{desk.status === 'closed' ? 'Closed' : 'Paused'} by {(desk.status === 'closed' ? desk.closedBy : desk.pausedBy)?.toLowerCase() === 'system' ? 'the system' : (desk.status === 'closed' ? desk.closedBy : desk.pausedBy)?.toLowerCase() || 'unknown'}.</span>
          {desk.statusNote?.reason ? <> Reason: {desk.statusNote.reason} ({desk.statusNote.by}, {when(desk.statusNote.at)})</> : null}
        </div>
      ) : null}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="customers">Customers{desk.stats.customers ? ` (${desk.stats.customers})` : ''}</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        <TabsContent value="customers" className="pt-4"><DeskCustomers slug={desk.slug} /></TabsContent>
        <TabsContent value="history" className="pt-4"><DeskHistory slug={desk.slug} version={version} /></TabsContent>
        <TabsContent value="overview" className="space-y-6 pt-4">

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="space-y-4 p-5">
          <div className="font-semibold">Desk</div>
          <div className="grid grid-cols-2 gap-4">
            {info('Rate mode', <RateModeLabel mode={desk.rateMode} />)}
            {info('Markdown', desk.rateMode === 'ZEUS' ? `₦${desk.markdownNgnPerUsd} per $1` : '—')}
            {desk.rateMode === 'ZEUS' ? info('NGNZ rate', (
              <span className="flex items-center gap-2">
                {desk.specialRate?.active
                  ? <>Storefront rate: ₦{desk.specialRate.marginNgn.toLocaleString()} below Obiex{desk.specialRate.ngnPerUsdNow != null ? ` (₦${desk.specialRate.ngnPerUsdNow.toLocaleString()} per $1 now)` : ''}{desk.specialRate.expiresAt ? `, until ${new Date(desk.specialRate.expiresAt).toLocaleDateString('en-GB')}` : ''}</>
                  : <>Ours{desk.generalNgnPerUsd ? `: ₦${desk.generalNgnPerUsd.toLocaleString()} per $1` : ''}{desk.specialRate ? ' (Storefront rate ended)' : ''}</>}
                {isSuper ? <button type="button" onClick={() => setDialog('special')} className="text-xs font-normal text-primary hover:underline">{desk.specialRate ? 'Change' : 'Set Storefront rate'}</button> : null}
                {isSuper && desk.specialRate ? <button type="button" onClick={() => setDialog('specialRemove')} className="text-xs font-normal text-red-600 hover:underline">Remove</button> : null}
              </span>
            )) : null}
            {info('Per-trade limit', desk.perTradeMaxNgn ? naira(desk.perTradeMaxNgn) : 'None')}
            {info('Daily limit', desk.dailyMaxNgn ? naira(desk.dailyMaxNgn) : 'None')}
            {info('Customers', desk.stats.customers ?? 0)}
            {info('Paid, 30 days', `${nairaShort(desk.stats.volume30dNgn)} · ${desk.stats.sales30d ?? 0} sales`)}
            {info('Trade Volume (all time)', `${nairaShort(desk.allTime.volumeNgn)} · ${desk.allTime.trades} trades`)}
            {info(desk.rateMode === 'SELF' ? 'ZeusODX fees (all time)' : 'Owner earnings (all time)', nairaShort(desk.rateMode === 'SELF' ? desk.allTime.feesNgn : desk.allTime.earningsNgn))}
            {info('Agreement', desk.agreement?.acceptedAt ? `${desk.agreement.version}, ${when(desk.agreement.acceptedAt)}` : 'Not accepted')}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="font-semibold">Owner</div>
          <div className="grid grid-cols-2 gap-4">
            {info('Name', desk.owner?.name || '—')}
            {info('Username', desk.owner?.username ? `@${desk.owner.username}` : '—')}
            {info('Email', desk.owner?.email || '—')}
            {info('KYC level', desk.owner?.kycLevel ?? '—')}
            {info('NGNZ balance', naira(desk.owner?.ngnzBalance))}
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Self rate</div>
            <SelfRateBadge status={sr.status} />
          </div>
          {sr.status === 'APPROVED' ? (
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(sr.rates).map(([coin, rate]) => (
                <div key={coin}>{info(`${coin} rate`, rate ? naira(rate) : 'Not set')}</div>
              ))}
              {info('Monthly payout limit', naira(sr.payoutLimitNgn))}
              {info('Fee', `${sr.fee.pct}% · min ₦${sr.fee.minNgn.toLocaleString()} · max ₦${sr.fee.maxNgn.toLocaleString()}`)}
            </div>
          ) : null}
          {desk.selfRateDecision?.at ? (
            <p className="text-sm text-muted-foreground">
              {sr.status === 'REJECTED' ? 'Rejected' : 'Decided'} by {desk.selfRateDecision.by}, {when(desk.selfRateDecision.at)}
              {desk.selfRateDecision.reason ? `: ${desk.selfRateDecision.reason}` : ''}
            </p>
          ) : null}
          {sr.status === 'NONE' ? <p className="text-sm text-muted-foreground">The owner hasn't applied.</p> : null}
          {isSuper && sr.status === 'PENDING' ? (
            <div className="flex gap-2">
              <Button onClick={() => setDialog('approve')}>Approve</Button>
              <Button variant="destructive" onClick={() => setDialog('reject')}>Reject</Button>
            </div>
          ) : null}
          {isSuper && sr.status === 'APPROVED' ? <Button variant="outline" onClick={() => setDialog('reject')}>Revoke Self rate</Button> : null}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <div className="font-semibold">Risk flags</div>
          <div className="flex flex-wrap gap-2">
            {RISK_FLAGS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => toggleFlag(f)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${desk.riskFlags.includes(f) ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-primary/10'}`}
              >
                {FLAG_LABEL[f]}
              </button>
            ))}
          </div>
          <div className="border-t pt-3">
            <div className="mb-2 font-semibold">Internal notes</div>
            <div className="flex gap-2">
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} placeholder="Only ZeusODX admins see this." />
              <Button onClick={addNote} disabled={savingNote || note.trim().length < 2}>Add</Button>
            </div>
            <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
              {desk.notes.length === 0 ? <li className="text-sm text-muted-foreground">No notes.</li> : desk.notes.map((n) => (
                <li key={n._id} className="rounded-md bg-primary/5 p-2 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <span className="whitespace-pre-wrap">{n.text}</span>
                    {isSuper ? <button type="button" onClick={() => deleteNote(n._id)} className="text-muted-foreground hover:text-red-600" aria-label="Delete note"><Trash2 className="h-3.5 w-3.5" /></button> : null}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">{n.by} · {when(n.at)}</div>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Open alerts</div>
            <Link to="/storefront/compliance" className="text-sm text-primary hover:underline">All alerts</Link>
          </div>
          {desk.openAlerts.length === 0 ? <p className="text-sm text-muted-foreground">None.</p> : desk.openAlerts.map((a) => (
            <div key={a._id} className="rounded-md border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-red-900 dark:text-red-200">{ALERT_LABEL[a.type]}</span>
                <Button size="sm" variant="outline" onClick={() => setAckId(a._id)}>Acknowledge</Button>
              </div>
              <div className="mt-1 text-red-900 dark:text-red-200">{a.detail}</div>
              <div className="mt-1 text-xs text-red-800 dark:text-red-200">{phone(a.waId)} · {a.orderReference} · {when(a.createdAt)}</div>
            </div>
          ))}
        </Card>
      </div>

      {app ? (
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div className="font-semibold">Self rate application <span className="text-sm font-normal text-muted-foreground">· submitted {when(app.submittedAt)}</span></div>
            <Button variant="outline" size="sm" onClick={recheck} disabled={rechecking}>{rechecking ? 'Checking…' : 'Run checks again'}</Button>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="grid grid-cols-2 gap-4">
              {app.cacNumber ? (
                <>
                  {info('CAC number', app.cacNumber)}
                  {info('Company type', (app.companyType || '').replace(/_/g, ' ').toLowerCase())}
                  {info('Business account', `${app.businessAccount?.bankName ?? ''} ${app.businessAccount?.accountNumber ?? ''}`)}
                  {info('Account name', app.businessAccount?.accountName)}
                  {info('Expected monthly volume', naira(app.expectedMonthlyVolumeNgn))}
                  <div className="col-span-2">{info('Source of funds', app.sourceOfFunds)}</div>
                </>
              ) : (
                <p className="col-span-2 text-sm text-muted-foreground">Applied in the app without business details (the form is off for now). Check the owner before approving. KYC level {desk.owner?.kycLevel ?? '—'}.</p>
              )}
            </div>
            <div><div className="mb-2 text-xs text-muted-foreground">Automatic checks</div><ChecksList checks={app.checks} /></div>
          </div>
        </Card>
      ) : null}

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="font-semibold">Recent sales</div>
          <Link to={`/storefront/sales?slug=${desk.slug}`} className="text-sm text-primary hover:underline">All sales</Link>
        </div>
        <Table>
          <TableHeader>
            <TableRow><TableHead>Reference</TableHead><TableHead>Customer</TableHead><TableHead>Coin</TableHead><TableHead className="text-right">Paid</TableHead><TableHead>Status</TableHead><TableHead>When</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {desk.recentSales.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No sales yet.</TableCell></TableRow>
            ) : desk.recentSales.map((s) => (
              <TableRow key={s.reference} className="cursor-pointer" onClick={() => setSaleRef(s.reference)}>
                <TableCell className="font-mono text-xs">{s.reference}</TableCell>
                <TableCell>{phone(s.whatsapp)}</TableCell>
                <TableCell>{s.amount ?? '—'} {s.coin}</TableCell>
                <TableCell className="text-right">{naira(s.naira)}</TableCell>
                <TableCell><SaleStatusBadge status={s.status} /></TableCell>
                <TableCell className="text-xs">{when(s.createdAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

        </TabsContent>
      </Tabs>

      <SpecialRateDialog desk={desk} open={dialog === 'special' || dialog === 'specialRemove'} startRemoving={dialog === 'specialRemove'} onOpenChange={(o) => setDialog(o ? (dialog ?? 'special') : null)} onDone={load} />
      <MessageOwnerDialog slug={desk.slug} open={dialog === 'message'} onOpenChange={(o) => setDialog(o ? 'message' : null)} />
      <AckAlertDialog alertId={ackId} open={!!ackId} onOpenChange={(o) => !o && setAckId(null)} onDone={load} />
      <EditDeskDialog desk={desk} open={dialog === 'edit'} onOpenChange={(o) => setDialog(o ? 'edit' : null)} onDone={load} />
      <ApproveDialog slug={desk.slug} suggestedLimit={app?.expectedMonthlyVolumeNgn ?? undefined} open={dialog === 'approve'} onOpenChange={(o) => setDialog(o ? 'approve' : null)} onDone={load} />
      <RejectDialog slug={desk.slug} revoke={sr.status === 'APPROVED'} open={dialog === 'reject'} onOpenChange={(o) => setDialog(o ? 'reject' : null)} onDone={load} />
      <SaleDialog reference={saleRef} open={!!saleRef} onOpenChange={(o) => !o && setSaleRef(null)} onChanged={load} />
    </div>
  );
}
