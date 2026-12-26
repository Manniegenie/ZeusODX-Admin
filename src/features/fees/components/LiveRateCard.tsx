import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { NumberInput } from '@/components/ui/number-input';
import { ngnMarkupService, type LiveRate, type RampSide } from '../services/ngnMarkupService';

const naira = (n: number | null | undefined) => (n == null ? '—' : `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`);
const when = (d: string | null | undefined) => (d ? new Date(d).toLocaleString() : '—');

const COPY: Record<RampSide, { title: string; obiex: string; sign: string; help: string }> = {
  offramp: {
    title: 'Off-ramp rate (customers sell $1)',
    obiex: 'Obiex pays us',
    sign: '−',
    help: 'Customers get Obiex’s sell rate minus this margin for every $1.',
  },
  onramp: {
    title: 'On-ramp rate (customers buy $1)',
    obiex: 'Obiex charges us',
    sign: '+',
    help: 'Customers pay Obiex’s buy rate plus this margin for every $1.',
  },
};

/**
 * The rate follows Obiex live (server: services/liveNairaRate.js); the only
 * thing set here is our margin in ₦ per $1. The box starts on the current margin.
 */
export function LiveRateCard({ side }: { side: RampSide }) {
  const copy = COPY[side];
  const [live, setLive] = useState<LiveRate | null>(null);
  const [input, setInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (fillInput: boolean) => {
    try {
      const data = await ngnMarkupService.getLive(side);
      setLive(data);
      setError('');
      if (fillInput) setInput(String(data.marginNgn));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the live rate');
    }
  }, [side]);

  useEffect(() => {
    load(true);
    const t = setInterval(() => load(false), 30_000); // the server refreshes from Obiex every 30 s
    return () => clearInterval(t);
  }, [load]);

  const margin = Number(input);
  const valid = input.trim() !== '' && Number.isFinite(margin) && margin >= 0 && margin <= 200;
  const preview = live?.obiexRate != null && valid ? (side === 'offramp' ? live.obiexRate - margin : live.obiexRate + margin) : null;

  async function save() {
    if (!valid) return toast.error('Enter a margin from ₦0 to ₦200 per $1');
    setSaving(true);
    try {
      const res = await ngnMarkupService.setMargin(side, margin);
      if (res.success) {
        toast.success(res.message || 'Margin saved');
        if (res.data) { setLive(res.data); setInput(String(res.data.marginNgn)); }
      } else {
        toast.error(res.message || 'Failed to save the margin');
        if (res.data) setLive(res.data);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to save the margin');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardContent className="p-6">
        <div className="bg-primary relative rounded-lg p-6 w-full text-white flex flex-col justify-center gap-4 mb-6">
          <span className="text-xs text-white/87">{copy.title}</span>
          <span className="text-4xl font-semibold">{naira(live?.rate)}</span>
          <span className="text-xs text-white/87">
            {copy.obiex} {naira(live?.obiexRate)} {copy.sign} our margin {naira(live?.marginNgn)}
          </span>
          <span className="text-xs text-white/87">Last refreshed from Obiex: {when(live?.liveAt)}</span>
          <div className="w-fit h-fit py-1 px-3 rounded-full bg-white text-primary absolute top-5 right-5 text-[11px]">
            {live?.source === 'obiex' ? (live.stale ? 'Live · not refreshing' : 'Live from Obiex') : 'Waiting for Obiex'}
          </div>
        </div>

        {live?.stale && (
          <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">
            Obiex rates haven’t loaded for over 10 minutes, so quotes are stopped until they come back.
          </div>
        )}
        {!!error && <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="flex flex-col gap-2 mb-4">
          <Label className="text-gray-800">Our margin (₦ per $1)</Label>
          <NumberInput
            value={input}
            onChange={(e) => setInput(e.target.value)}
            allowDecimal={true}
            placeholder="₦0"
            className="w-full mt-2 p-3 h-10 border border-gray-300 rounded"
          />
          <span className="text-gray-800 text-xs">
            {copy.help} From ₦0 to ₦200.{preview != null && ` At this margin the rate is ${naira(preview)} now.`}
          </span>
        </div>
        <Button className="w-full bg-primary h-10 text-white" onClick={save} disabled={saving || !valid || margin === live?.marginNgn}>
          {saving ? 'Saving…' : 'Save margin'}
        </Button>
      </CardContent>
    </Card>
  );
}
