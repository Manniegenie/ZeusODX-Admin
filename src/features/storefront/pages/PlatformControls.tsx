import { useCallback, useContext, useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { StorefrontService, errorMessage } from '../services/storefrontService';
import { SETTING_KEYS, type PlatformSettings, type SettingKey } from '../types/storefront';
import { when, useIsSuperAdmin } from '../lib/format';

const SETTING_INFO: Record<SettingKey, { label: string; hint: string; group: 'Self rate' | 'Desks' | 'Alerts' }> = {
  selfFeePct: { label: 'Fee (%)', hint: 'Per Self rate payout, unless a desk has its own fee', group: 'Self rate' },
  selfFeeMinNgn: { label: 'Fee minimum (₦)', hint: '', group: 'Self rate' },
  selfFeeMaxNgn: { label: 'Fee maximum (₦)', hint: '', group: 'Self rate' },
  selfMinCoverNgn: { label: 'Minimum NGNZ balance to quote (₦)', hint: 'Stella stops quoting a Self rate desk below this', group: 'Self rate' },
  maxMarkdownNgnPerUsd: { label: 'Maximum markdown (₦ per $1)', hint: 'Highest markdown a ZeusODX rate desk can set', group: 'Desks' },
  newDeskPerTradeMaxNgn: { label: 'New desk per-trade limit (₦)', hint: 'Applied when a desk opens', group: 'Desks' },
  newDeskDailyMaxNgn: { label: 'New desk daily limit (₦)', hint: 'Applied when a desk opens', group: 'Desks' },
  minPayoutNgn: { label: 'Minimum payout (₦)', hint: 'Smaller sales go to review instead of being paid', group: 'Desks' },
  transferFeeNgn: { label: 'Transfer fee per payout (₦)', hint: "The customer's total fee per bank transfer (a split sale pays one per account). Obiex's fee comes out of it", group: 'Desks' },
  obiexPayoutFeeNgn: { label: "Obiex's fee per transfer (₦)", hint: 'What Obiex takes off each bank transfer. Added to what Obiex is asked to send, so the customer gets their full share; ZeusODX keeps the transfer fee minus this', group: 'Desks' },
  earlySellMaxNgn: { label: 'Sell at detection up to (₦)', hint: 'ZeusODX rate USDT/USDC deposits are sold as soon as they’re seen (paid once confirmed); 0 turns it off', group: 'Desks' },
  quoteHonourMinutes: { label: 'Honour quotes for (minutes)', hint: 'An owner can’t lower their rate for this long after quoting (default 10); 0 turns it off', group: 'Desks' },
  largeTradeNgn: { label: 'Large trade (₦)', hint: 'Payouts at or above this raise an alert; 0 turns it off', group: 'Alerts' },
  velocityCount: { label: 'Deposits from one number', hint: 'This many in the window raises an alert; 0 turns it off', group: 'Alerts' },
  velocityWindowMinutes: { label: 'Window (minutes)', hint: '', group: 'Alerts' },
};

export function PlatformControls() {
  const titleCtx = useContext(DashboardTitleContext);
  const isSuper = useIsSuperAdmin();
  const [s, setS] = useState<PlatformSettings | null>(null);
  const [message, setMessage] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => { titleCtx?.setTitle('Storefront platform controls'); }, [titleCtx]);

  const apply = (next: PlatformSettings) => {
    setS(next);
    setMessage(next.killSwitch.message || '');
    setValues(Object.fromEntries(SETTING_KEYS.map((k) => [k, next.overrides[k] === null ? '' : String(next.overrides[k])])));
  };
  const load = useCallback(async () => {
    try { apply(await StorefrontService.settings()); } catch (err) { toast.error(errorMessage(err, 'Could not load settings')); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (patch: Parameters<typeof StorefrontService.updateSettings>[0], done: string) => {
    setBusy(true);
    try {
      apply(await StorefrontService.updateSettings(patch));
      toast.success(done);
    } catch (err) {
      toast.error(errorMessage(err));
      load();
    } finally {
      setBusy(false);
    }
  };

  const toggleKill = (k: 'selling' | 'payouts', on: boolean) => {
    const what = k === 'selling' ? 'Stop new sales at every desk' : 'Hold every payout (deposits wait, unpaid)';
    if (!window.confirm(on ? `${what}?` : `Turn this back on for every desk?`)) return;
    save({ killSwitch: { [k]: on, ...(on ? { message: message.trim() || null } : {}) } }, on ? 'Kill switch on' : 'Kill switch off');
  };

  const togglePair = (code: string) => {
    if (!s) return;
    const next = s.disabledPairs.includes(code) ? s.disabledPairs.filter((p) => p !== code) : [...s.disabledPairs, code];
    save({ disabledPairs: next }, s.disabledPairs.includes(code) ? `${code} back on` : `${code} switched off`);
  };

  const saveValues = () => {
    if (!s) return;
    const patch: Partial<Record<SettingKey, number | null>> = {};
    for (const k of SETTING_KEYS) {
      const raw = (values[k] ?? '').trim();
      const v = raw === '' ? null : Number(raw);
      if (v !== null && !Number.isFinite(v)) return toast.error(`${SETTING_INFO[k].label} must be a number.`);
      if (v !== s.overrides[k]) patch[k] = v;
    }
    if (!Object.keys(patch).length) return toast.info('Nothing changed.');
    save({ values: patch }, 'Settings saved');
  };

  if (!s) return <div className="p-6 text-muted-foreground">Loading…</div>;
  const ks = s.killSwitch;
  const coins = [...new Set(s.pairs.map((p) => p.coin))];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Platform controls</h1>
        <p className="text-muted-foreground">Apply to every Storefront desk. Every change is recorded in the audit log.{isSuper ? '' : ' Only super admins can change them.'}</p>
      </div>

      <Card className={`space-y-4 p-5 ${ks.selling || ks.payouts ? 'border-red-300 dark:border-red-800' : ''}`}>
        <div className="flex items-center gap-2 font-semibold"><AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />Kill switch</div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
            <div>
              <div className="font-medium">Stop selling</div>
              <p className="text-sm text-muted-foreground">No new quotes, addresses or sales. Stella tells customers the message below. Deposits already sent are still paid.</p>
            </div>
            <Switch checked={ks.selling} onCheckedChange={(v) => toggleKill('selling', v)} disabled={!isSuper || busy} />
          </div>
          <div className="flex items-start justify-between gap-4 rounded-lg border p-4">
            <div>
              <div className="font-medium">Hold payouts</div>
              <p className="text-sm text-muted-foreground">Deposits that arrive wait instead of being paid, and are paid at the live rate within a minute of turning this off.</p>
            </div>
            <Switch checked={ks.payouts} onCheckedChange={(v) => toggleKill('payouts', v)} disabled={!isSuper || busy} />
          </div>
        </div>
        {s.withdrawalsDisabled ? <p className="text-sm text-red-700 dark:text-red-200">Withdrawals are switched off for all of ZeusODX on the server, so payouts are held whatever this says.</p> : null}
        <div className="space-y-1.5">
          <Label>Message Stella gives customers while selling is stopped</Label>
          <div className="flex gap-2">
            <Textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} maxLength={300} placeholder="Selling is paused for a short while. Please try again soon." disabled={!isSuper} />
            {isSuper ? <Button variant="outline" disabled={busy || message === (ks.message || '')} onClick={() => save({ killSwitch: { message: message.trim() || null } }, 'Message saved')}>Save</Button> : null}
          </div>
        </div>
        {ks.at ? <p className="text-xs text-muted-foreground">Last changed by {ks.by}, {when(ks.at)}</p> : null}
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <div className="font-semibold">Coins and networks</div>
          <p className="text-sm text-muted-foreground">Switch one off during a network or provider outage. Stella stops offering it; deposits already sent still settle.</p>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {coins.map((coin) => (
            <div key={coin} className="rounded-lg border p-3">
              <div className="mb-2 font-medium">{coin}</div>
              {s.pairs.filter((p) => p.coin === coin).map((p) => (
                <div key={p.code} className="flex items-center justify-between py-1 text-sm">
                  <span>{p.name}</span>
                  <Switch checked={!s.disabledPairs.includes(p.code)} onCheckedChange={() => togglePair(p.code)} disabled={!isSuper || busy} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>

      <Card className="space-y-4 p-5">
        <div>
          <div className="font-semibold">Fees, limits and alerts</div>
          <p className="text-sm text-muted-foreground">Blank uses the server default (shown). A desk's own fee or limits, set on the desk, still win.</p>
        </div>
        {(['Self rate', 'Desks', 'Alerts'] as const).map((group) => (
          <div key={group} className="space-y-3">
            <div className="text-sm font-medium">{group}</div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {SETTING_KEYS.filter((k) => SETTING_INFO[k].group === group).map((k) => (
                <div key={k} className="space-y-1.5">
                  <Label>{SETTING_INFO[k].label}</Label>
                  <Input type="number" min={0} step="any" value={values[k] ?? ''} placeholder={`Default ${s.defaults[k].toLocaleString()}`} onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))} disabled={!isSuper} />
                  <p className="text-xs text-muted-foreground">In use: {s.values[k].toLocaleString()}{SETTING_INFO[k].hint ? ` · ${SETTING_INFO[k].hint}` : ''}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
        {isSuper ? <Button onClick={saveValues} disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</Button> : null}
      </Card>
    </div>
  );
}
