import { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import type { ApplicationRow } from '../types/storefront';
import { ChecksList } from '../components/shared';
import { naira, when, useIsSuperAdmin } from '../lib/format';
import { ApproveDialog, RejectDialog } from '../components/dialogs';

type Status = 'PENDING' | 'APPROVED' | 'REJECTED';

export function SelfRateApplications() {
  const titleCtx = useContext(DashboardTitleContext);
  const isSuper = useIsSuperAdmin();
  const [status, setStatus] = useState<Status>('PENDING');
  const [rows, setRows] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [rechecking, setRechecking] = useState<string | null>(null);
  const [approve, setApprove] = useState<ApplicationRow | null>(null);
  const [reject, setReject] = useState<ApplicationRow | null>(null);

  useEffect(() => { titleCtx?.setTitle('Self rate applications'); }, [titleCtx]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await StorefrontService.applications(status));
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load applications'));
    } finally {
      setLoading(false);
    }
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const recheck = async (slug: string) => {
    setRechecking(slug);
    try {
      await StorefrontService.recheck(slug);
      toast.success(`Checks run again for @${slug}`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRechecking(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Self rate applications</h1>
          <p className="text-muted-foreground">Owners asking to pay customers at their own rate from their NGNZ balance.</p>
        </div>
        <Button onClick={load} disabled={loading} className="flex items-center gap-2"><RefreshCw className="h-4 w-4" />Refresh</Button>
      </div>

      <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
        <TabsList>
          <TabsTrigger value="PENDING">Pending</TabsTrigger>
          <TabsTrigger value="APPROVED">Approved</TabsTrigger>
          <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
        </TabsList>
      </Tabs>

      {rows.length === 0 ? (
        <Card className="p-10 text-center text-muted-foreground">{loading ? 'Loading…' : `No ${status.toLowerCase()} applications.`}</Card>
      ) : rows.map((r) => {
        const app = r.application;
        const allPassed = !!(app?.checks?.kyc?.ok && (!app.cacNumber || (app.checks.cac?.ok && app.checks.director?.ok && app.checks.bankName?.ok)));
        return (
          <Card key={r.slug} className="space-y-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link to={`/storefront/desks/${r.slug}`} className="text-lg font-semibold hover:underline">@{r.slug}</Link>
                <span className="ml-2 text-muted-foreground">{r.businessName}</span>
                <div className="text-sm text-muted-foreground">{r.owner?.name} · {r.owner?.email} · submitted {when(app?.submittedAt)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => recheck(r.slug)} disabled={rechecking === r.slug}>{rechecking === r.slug ? 'Checking…' : 'Run checks again'}</Button>
                {isSuper && status === 'PENDING' ? (
                  <>
                    <Button size="sm" onClick={() => setApprove(r)}>{allPassed ? 'Approve' : 'Approve anyway'}</Button>
                    <Button size="sm" variant="destructive" onClick={() => setReject(r)}>Reject</Button>
                  </>
                ) : null}
                {isSuper && status === 'APPROVED' ? <Button size="sm" variant="outline" onClick={() => setReject(r)}>Revoke</Button> : null}
              </div>
            </div>
            {app ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {app.cacNumber ? (
                    <>
                      <div><div className="text-xs text-muted-foreground">CAC number</div>{app.cacNumber} ({(app.companyType || '').replace(/_/g, ' ').toLowerCase()})</div>
                      <div><div className="text-xs text-muted-foreground">Business account</div>{app.businessAccount?.bankName} {app.businessAccount?.accountNumber}</div>
                      <div><div className="text-xs text-muted-foreground">Expected monthly volume</div>{naira(app.expectedMonthlyVolumeNgn)}</div>
                    </>
                  ) : <div className="col-span-2 text-muted-foreground">Applied in the app without business details (the form is off for now). Check the owner before approving.</div>}
                  <div><div className="text-xs text-muted-foreground">Owner KYC level</div>{r.owner?.kycLevel ?? '—'}</div>
                  {app.sourceOfFunds ? <div className="col-span-2"><div className="text-xs text-muted-foreground">Source of funds</div>{app.sourceOfFunds}</div> : null}
                  {r.decision?.at ? <div className="col-span-2 text-muted-foreground">Decided by {r.decision.by}, {when(r.decision.at)}{r.decision.reason ? `: ${r.decision.reason}` : ''}</div> : null}
                  {status === 'APPROVED' ? <div className="col-span-2 text-muted-foreground">Payout limit {naira(r.selfRate.payoutLimitNgn)} a month · fee {r.selfRate.fee.pct}% (₦{r.selfRate.fee.minNgn}–₦{r.selfRate.fee.maxNgn.toLocaleString()})</div> : null}
                </div>
                <ChecksList checks={app.checks} />
              </div>
            ) : null}
          </Card>
        );
      })}

      {approve ? <ApproveDialog slug={approve.slug} suggestedLimit={approve.application?.expectedMonthlyVolumeNgn ?? undefined} open onOpenChange={(o) => !o && setApprove(null)} onDone={load} /> : null}
      {reject ? <RejectDialog slug={reject.slug} revoke={status === 'APPROVED'} open onOpenChange={(o) => !o && setReject(null)} onDone={load} /> : null}
    </div>
  );
}
