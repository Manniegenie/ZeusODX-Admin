import { useContext, useEffect } from 'react';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { LiveRateCard } from '@/features/fees/components/LiveRateCard';

/** On-ramp rate: live from Obiex; only our margin is set here. */
export function OnrampManagement() {
  const titleCtx = useContext(DashboardTitleContext);
  useEffect(() => {
    titleCtx?.setTitle('On-ramp Rate');
    titleCtx?.setBreadcrumb(['Fees & Rates', 'NGN Rates', 'On-ramp management']);
  }, [titleCtx]);
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <LiveRateCard side="onramp" />
    </div>
  );
}

export default OnrampManagement;
