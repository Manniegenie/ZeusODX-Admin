import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Activity, RefreshCw, PlayCircle } from 'lucide-react';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import axios from '@/core/services/axios';
import type { RootState } from '@/core/store/store';

// Health of every outside service the platform depends on (email, crypto,
// bills, KYC, SMS, push, prices). The server checks them every 6 hours with
// read-only calls (services/serviceHealth.js) and emails super admins when
// one goes down or recovers. Super admins can run the checks now (2FA code).

type Status = 'up' | 'degraded' | 'down' | 'skipped' | 'unknown';
interface Service {
  key: string; name: string; group: string; status: Status;
  latencyMs: number | null; detail: string | null; checkedAt: string | null;
  history: { status: Status; checkedAt: string; latencyMs: number | null }[];
}

const COLOR: Record<Status, string> = {
  up: '#0B7A4B', degraded: '#A15C07', down: '#B42318', skipped: '#9CA3AF', unknown: '#9CA3AF',
};
const LABEL: Record<Status, string> = {
  up: 'Up', degraded: 'Slow', down: 'Down', skipped: 'Not configured', unknown: 'Not checked yet',
};
const GROUP_ORDER = ['Core', 'Email', 'Money', 'Identity', 'Messaging', 'Prices'];

const ago = (iso: string | null) => {
  if (!iso) return '—';
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
};

function Dot({ status }: { status: Status }) {
  return <span className="inline-block w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLOR[status] }} />;
}

export function ServiceHealth() {
  const titleCtx = useContext(DashboardTitleContext);
  const { user } = useSelector((state: RootState) => state.auth);
  const isSuperAdmin = user?.role === 'super_admin';
  const [services, setServices] = useState<Service[]>([]);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [schedule, setSchedule] = useState('');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    titleCtx?.setTitle('Service Health');
    titleCtx?.setBreadcrumb(['Audit & Monitoring', 'Service Health']);
  }, [titleCtx]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get('/admin/service-health');
      setServices(res.data?.data?.services || []);
      setLastRun(res.data?.data?.lastRun || null);
      setSchedule(res.data?.data?.schedule || '');
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string; message?: string } } };
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Failed to load service health');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const runNow = async () => {
    setRunning(true);
    try {
      await axios.post('/admin/service-health/run', {});
      toast.success('Checks finished');
      await load();
    } catch (e: unknown) {
      const err = e as { response?: { data?: { error?: string; message?: string } } };
      toast.error(err.response?.data?.error || err.response?.data?.message || 'Could not run the checks');
    } finally {
      setRunning(false);
    }
  };

  const counts = useMemo(() => {
    const c: Record<Status, number> = { up: 0, degraded: 0, down: 0, skipped: 0, unknown: 0 };
    services.forEach((s) => { c[s.status] += 1; });
    return c;
  }, [services]);

  const groups = useMemo(() => {
    const g: Record<string, Service[]> = {};
    services.forEach((s) => { (g[s.group] = g[s.group] || []).push(s); });
    return GROUP_ORDER.filter((k) => g[k]).map((k) => [k, g[k]] as const);
  }, [services]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2"><Activity className="w-5 h-5" /> Service health</h2>
          <p className="text-sm text-muted-foreground">
            Outside services the platform depends on. Last checked {ago(lastRun)}. {schedule}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={load} disabled={loading} className="gap-2">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
          {isSuperAdmin && (
            <Button onClick={runNow} disabled={running} className="gap-2">
              <PlayCircle className="w-4 h-4" /> {running ? 'Checking…' : 'Run checks now'}
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="py-4 flex flex-wrap gap-6 text-sm">
          {(['up', 'degraded', 'down', 'skipped'] as Status[]).map((s) => (
            <div key={s} className="flex items-center gap-2">
              <Dot status={s} />
              <span className="font-semibold">{counts[s]}</span>
              <span className="text-muted-foreground">{LABEL[s]}</span>
            </div>
          ))}
          {counts.down > 0 && (
            <span className="font-medium" style={{ color: COLOR.down }}>
              {counts.down} service{counts.down > 1 ? 's are' : ' is'} down: customers may be affected.
            </span>
          )}
        </CardContent>
      </Card>

      {!loading && services.length === 0 && (
        <Card><CardContent className="py-10 text-center text-muted-foreground">No checks have run yet. They run every 6 hours, and about 90 seconds after the server starts.</CardContent></Card>
      )}

      {groups.map(([group, list]) => (
        <div key={group} className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group}</h3>
          <Card>
            <CardContent className="p-0 divide-y">
              {list.map((s) => (
                <div key={s.key} className="px-4 py-3 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <div className="flex items-center gap-2 min-w-[220px]">
                    <Dot status={s.status} />
                    <span className="font-medium">{s.name}</span>
                  </div>
                  <span className="text-sm font-medium min-w-[110px]" style={{ color: COLOR[s.status] }}>{LABEL[s.status]}</span>
                  <span className="text-sm text-muted-foreground flex-1 min-w-[200px] break-words">{s.detail || '—'}</span>
                  <span className="text-xs text-muted-foreground w-16 text-right">{s.latencyMs != null ? `${s.latencyMs} ms` : ''}</span>
                  <span className="text-xs text-muted-foreground w-24 text-right">{ago(s.checkedAt)}</span>
                  {/* last 12 checks, newest on the right */}
                  <div className="flex gap-0.5" title="Last 12 checks (newest on the right)">
                    {[...s.history].reverse().map((h, i) => (
                      <span key={i} className="inline-block w-2 h-4 rounded-sm" style={{ background: COLOR[h.status] }}
                        title={`${LABEL[h.status]} · ${new Date(h.checkedAt).toLocaleString()}${h.latencyMs != null ? ` · ${h.latencyMs} ms` : ''}`} />
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      ))}
    </div>
  );
}
