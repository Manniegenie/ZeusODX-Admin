import { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import { ALERT_LABEL, type Alert, type AlertType, type Block, type BlockKind } from '../types/storefront';
import { Pager } from '../components/shared';
import { AckAlertDialog } from '../components/dialogs';
import { naira, phone, when, useIsSuperAdmin } from '../lib/format';

const KIND_LABEL: Record<BlockKind, string> = { WHATSAPP: 'WhatsApp number', BANK_ACCOUNT: 'Bank account' };

/** Block a WhatsApp number or a bank account, Storefront-wide. */
export function BlockDialog({ preset, open, onOpenChange, onDone }: {
  preset: { kind: BlockKind; value: string } | null; open: boolean; onOpenChange: (o: boolean) => void; onDone: () => void;
}) {
  const [kind, setKind] = useState<BlockKind>('WHATSAPP');
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setKind(preset?.kind || 'WHATSAPP');
    setValue(preset?.value || '');
    setReason('');
  }, [open, preset]);

  const submit = async () => {
    if (reason.trim().length < 3) return toast.error('Give a reason for the block.');
    setBusy(true);
    try {
      await StorefrontService.addBlock(kind, value.trim(), reason.trim());
      toast.success('Blocked');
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
          <DialogTitle>Block {KIND_LABEL[kind].toLowerCase()}</DialogTitle>
          <DialogDescription>
            {kind === 'WHATSAPP'
              ? 'Stella stops replying to this number at every desk, it can\'t start a sale, and any deposit it sends goes to review instead of being paid.'
              : 'This account can\'t be saved or paid at any desk; a sale paying it goes to review.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {!preset ? (
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={kind} onValueChange={(v) => setKind(v as BlockKind)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="WHATSAPP">WhatsApp number</SelectItem><SelectItem value="BANK_ACCOUNT">Bank account number</SelectItem></SelectContent>
              </Select>
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label>{kind === 'WHATSAPP' ? 'Number' : 'Account number (any bank)'}</Label>
            <Input value={value} onChange={(e) => setValue(e.target.value)} disabled={!!preset} placeholder={kind === 'WHATSAPP' ? '2348012345678 or 08012345678' : '0123456789'} />
          </div>
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} placeholder="e.g. Fraud report from GTBank, case 4471" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>Cancel</Button>
          <Button variant="destructive" onClick={submit} disabled={busy}>{busy ? 'Blocking…' : 'Block'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Alerts() {
  const [status, setStatus] = useState<'OPEN' | 'ACKNOWLEDGED' | 'all'>('OPEN');
  const [type, setType] = useState<AlertType | 'all'>('all');
  const [rows, setRows] = useState<Alert[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [ackId, setAckId] = useState<string | null>(null);
  const load = useCallback(() => {
    StorefrontService.alerts({ status, type, page }).then((r) => { setRows(r.items); setTotal(r.total); }).catch((err) => toast.error(errorMessage(err)));
  }, [status, type, page]);
  useEffect(() => { load(); }, [load]);

  return (
    <Card className="p-4">
      <div className="flex flex-wrap gap-3 pb-4">
        <Select value={status} onValueChange={(v) => { setPage(1); setStatus(v as typeof status); }}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="OPEN">Open</SelectItem><SelectItem value="ACKNOWLEDGED">Acknowledged</SelectItem><SelectItem value="all">All</SelectItem></SelectContent>
        </Select>
        <Select value={type} onValueChange={(v) => { setPage(1); setType(v as typeof type); }}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All types</SelectItem>{(Object.keys(ALERT_LABEL) as AlertType[]).map((t) => <SelectItem key={t} value={t}>{ALERT_LABEL[t]}</SelectItem>)}</SelectContent>
        </Select>
        <p className="self-center text-xs text-muted-foreground">Thresholds are in Platform controls. Alerts don't stop a sale by themselves.</p>
      </div>
      <Table>
        <TableHeader>
          <TableRow><TableHead>When</TableHead><TableHead>Type</TableHead><TableHead>Desk</TableHead><TableHead>Customer</TableHead><TableHead>Detail</TableHead><TableHead className="text-right">Payout</TableHead><TableHead /></TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? <TableRow><TableCell colSpan={7} className="py-8 text-center text-muted-foreground">No alerts.</TableCell></TableRow> : rows.map((a) => (
            <TableRow key={a._id}>
              <TableCell className="whitespace-nowrap text-xs">{when(a.createdAt)}</TableCell>
              <TableCell className="text-sm font-medium">{ALERT_LABEL[a.type]}</TableCell>
              <TableCell><Link to={`/storefront/desks/${a.desk}`} className="hover:underline">@{a.desk}</Link></TableCell>
              <TableCell><Link to={`/storefront/lookup?q=${a.waId}`} className="hover:underline">{phone(a.waId)}</Link></TableCell>
              <TableCell className="text-sm">{a.detail}<div className="font-mono text-xs text-muted-foreground">{a.orderReference}</div></TableCell>
              <TableCell className="text-right">{naira(a.amountNgn)}</TableCell>
              <TableCell className="text-right">
                {a.status === 'OPEN'
                  ? <Button size="sm" variant="outline" onClick={() => setAckId(a._id)}>Acknowledge</Button>
                  : <div className="text-xs text-muted-foreground">{a.ackBy}, {when(a.ackAt)}<div>{a.ackNote}</div></div>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager page={page} limit={25} total={total} onPage={setPage} />
      <AckAlertDialog alertId={ackId} open={!!ackId} onOpenChange={(o) => !o && setAckId(null)} onDone={load} />
    </Card>
  );
}

function Blocklist() {
  const isSuper = useIsSuperAdmin();
  const [kind, setKind] = useState<BlockKind | 'all'>('all');
  const [active, setActive] = useState(true);
  const [rows, setRows] = useState<Block[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [adding, setAdding] = useState(false);
  const load = useCallback(() => {
    StorefrontService.blocks({ kind, active, page }).then((r) => { setRows(r.items); setTotal(r.total); }).catch((err) => toast.error(errorMessage(err)));
  }, [kind, active, page]);
  useEffect(() => { load(); }, [load]);

  const lift = async (b: Block) => {
    const reason = window.prompt(`Lift the block on ${b.value}? Why?`);
    if (!reason || reason.trim().length < 3) return;
    try {
      await StorefrontService.liftBlock(b.id, reason.trim());
      toast.success('Block lifted');
      load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-3 pb-4">
        <Select value={kind} onValueChange={(v) => { setPage(1); setKind(v as BlockKind | 'all'); }}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">Numbers and accounts</SelectItem><SelectItem value="WHATSAPP">WhatsApp numbers</SelectItem><SelectItem value="BANK_ACCOUNT">Bank accounts</SelectItem></SelectContent>
        </Select>
        <Select value={active ? 'active' : 'lifted'} onValueChange={(v) => { setPage(1); setActive(v === 'active'); }}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="lifted">Lifted</SelectItem></SelectContent>
        </Select>
        {isSuper ? <Button className="ml-auto flex items-center gap-2" variant="destructive" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Block</Button> : null}
      </div>
      <Table>
        <TableHeader><TableRow><TableHead>Blocked</TableHead><TableHead>Type</TableHead><TableHead>Reason</TableHead><TableHead>By</TableHead><TableHead>When</TableHead><TableHead /></TableRow></TableHeader>
        <TableBody>
          {rows.length === 0 ? <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Nothing blocked.</TableCell></TableRow> : rows.map((b) => (
            <TableRow key={b.id}>
              <TableCell><Link to={`/storefront/lookup?q=${b.value}`} className="font-mono hover:underline">{b.kind === 'WHATSAPP' ? phone(b.value) : b.value}</Link></TableCell>
              <TableCell className="text-sm">{KIND_LABEL[b.kind]}</TableCell>
              <TableCell className="text-sm">{b.reason}</TableCell>
              <TableCell className="text-sm">{b.by}</TableCell>
              <TableCell className="text-xs">{when(b.createdAt)}{b.liftedAt ? <div>Lifted {when(b.liftedAt)} by {b.liftedBy}</div> : null}</TableCell>
              <TableCell className="text-right">{isSuper && b.active ? <Button size="sm" variant="outline" onClick={() => lift(b)}>Lift</Button> : null}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Pager page={page} limit={25} total={total} onPage={setPage} />
      <BlockDialog preset={null} open={adding} onOpenChange={setAdding} onDone={load} />
    </Card>
  );
}

export function StorefrontCompliance() {
  const titleCtx = useContext(DashboardTitleContext);
  const [key, setKey] = useState(0);
  useEffect(() => { titleCtx?.setTitle('Storefront compliance'); }, [titleCtx]);
  return (
    <div className="space-y-6" key={key}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Compliance</h1>
          <p className="text-muted-foreground">Alerts on large or rapid trades, and numbers and accounts ZeusODX won't trade with.</p>
        </div>
        <Button variant="outline" onClick={() => setKey((k) => k + 1)}><RefreshCw className="h-4 w-4" /></Button>
      </div>
      <Tabs defaultValue="alerts">
        <TabsList><TabsTrigger value="alerts">Alerts</TabsTrigger><TabsTrigger value="blocks">Blocklist</TabsTrigger></TabsList>
        <TabsContent value="alerts" className="pt-4"><Alerts /></TabsContent>
        <TabsContent value="blocks" className="pt-4"><Blocklist /></TabsContent>
      </Tabs>
    </div>
  );
}
