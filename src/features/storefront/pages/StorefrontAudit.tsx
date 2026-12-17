import { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import type { AuditEntry } from '../types/storefront';
import { Pager } from '../components/shared';
import { when } from '../lib/format';
import { describeAudit } from '../lib/audit';

const ACTIONS: { value: string; label: string }[] = [
  { value: 'all', label: 'All changes' },
  { value: 'desk.status', label: 'Desk status' },
  { value: 'desk.update', label: 'Desk edits' },
  { value: 'desk.flags', label: 'Risk flags' },
  { value: 'desk.note', label: 'Notes' },
  { value: 'desk.message', label: 'Messages to owners' },
  { value: 'selfRate.approve', label: 'Self rate approved' },
  { value: 'selfRate.reject', label: 'Self rate rejected' },
  { value: 'sale.resolve', label: 'Sales resolved' },
  { value: 'alert.ack', label: 'Alerts acknowledged' },
  { value: 'block.add', label: 'Blocks added' },
  { value: 'block.lift', label: 'Blocks lifted' },
  { value: 'settings.update', label: 'Platform controls' },
  { value: 'export.sales', label: 'Sales exports' },
  { value: 'export.desks', label: 'Desk exports' },
];

export function StorefrontAudit() {
  const titleCtx = useContext(DashboardTitleContext);
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ action: 'all', slug: '', by: '' });
  const [draft, setDraft] = useState({ slug: '', by: '' });

  useEffect(() => { titleCtx?.setTitle('Storefront audit log'); }, [titleCtx]);

  const load = useCallback(async () => {
    try {
      const r = await StorefrontService.audit({ action: filters.action === 'all' ? undefined : filters.action, slug: filters.slug || undefined, by: filters.by || undefined, page });
      setRows(r.items);
      setTotal(r.total);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load the audit log'));
    }
  }, [filters, page]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Audit log</h1>
        <p className="text-muted-foreground">Every change an admin made to Storefront: who, what, and why.</p>
      </div>
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3 pb-4">
          <Select value={filters.action} onValueChange={(v) => { setPage(1); setFilters((f) => ({ ...f, action: v })); }}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>{ACTIONS.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent>
          </Select>
          <form className="flex flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setFilters((f) => ({ ...f, slug: draft.slug.trim().replace(/^@/, ''), by: draft.by.trim() })); }}>
            <Input value={draft.slug} onChange={(e) => setDraft((d) => ({ ...d, slug: e.target.value }))} placeholder="Desk username" className="max-w-[200px]" />
            <Input value={draft.by} onChange={(e) => setDraft((d) => ({ ...d, by: e.target.value }))} placeholder="Admin email" className="max-w-[240px]" />
            <Button type="submit" variant="outline"><Search className="h-4 w-4" /></Button>
          </form>
        </div>
        <Table>
          <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Who</TableHead><TableHead>Desk</TableHead><TableHead>What</TableHead><TableHead>Reason</TableHead></TableRow></TableHeader>
          <TableBody>
            {rows.length === 0 ? <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No entries.</TableCell></TableRow> : rows.map((e) => (
              <TableRow key={e._id}>
                <TableCell className="whitespace-nowrap text-xs">{when(e.createdAt)}</TableCell>
                <TableCell className="text-sm">{e.by}</TableCell>
                <TableCell>{e.slug ? <Link to={`/storefront/desks/${e.slug}`} className="hover:underline">@{e.slug}</Link> : '—'}</TableCell>
                <TableCell className="text-sm">{describeAudit(e)}</TableCell>
                <TableCell className="text-sm text-muted-foreground">{e.reason || '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager page={page} limit={50} total={total} onPage={setPage} />
      </Card>
    </div>
  );
}
