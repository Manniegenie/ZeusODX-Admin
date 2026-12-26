import { useContext, useEffect } from 'react';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { LiveRateCard } from '@/features/fees/components/LiveRateCard';

/** Off-ramp rate: live from Obiex; only our margin is set here. */
export function OfframpManagement() {
  const titleCtx = useContext(DashboardTitleContext);
  useEffect(() => {
    titleCtx?.setTitle('Off-ramp Rate');
    titleCtx?.setBreadcrumb(['Fees & Rates', 'NGN Rates', 'Off-ramp management']);
  }, [titleCtx]);
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <LiveRateCard side="offramp" />
    </div>
  );
}

export default OfframpManagement;
