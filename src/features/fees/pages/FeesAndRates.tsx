import { useContext, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { columns } from '../components/columns';
import { DataTable } from '../components/data-table';
import { DashboardTitleContext } from '@/layouts/DashboardTitleContext';
import { fetchCryptoFees } from '../store/cryptoFeeSlice';
import { LiveRateCard } from '../components/LiveRateCard';
import type { AppDispatch, RootState } from '@/core/store/store';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link } from 'react-router-dom';

export function FeesAndRates() {
  const dispatch = useDispatch<AppDispatch>();
  const { fees, loading, error } = useSelector((state: RootState) => state.cryptoFee);
  const titleCtx = useContext(DashboardTitleContext);

  useEffect(() => {
    titleCtx?.setTitle('Fees & Rates');
    titleCtx?.setBreadcrumb([
      'Fees & Rates',
      'Crypto Fees',
      'View all fees & rates',
    ]);
    
    dispatch(fetchCryptoFees());
  }, [dispatch]);

  return (
    <div className="w-full bg-white space-y-6 p-4 rounded">
      <Tabs defaultValue="crypto-fees" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="crypto-fees">Crypto Fees</TabsTrigger>
          <TabsTrigger value="onramp-rate">Onramp Rate</TabsTrigger>
          <TabsTrigger value="offramp-rate">Offramp Rate</TabsTrigger>
        </TabsList>

        <TabsContent value="crypto-fees" className="mt-6">
          <div className="w-full space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold">Crypto Fees</h3>
                <p className="text-sm text-gray-600">Manage cryptocurrency network fees</p>
              </div>
              <div className="flex gap-2">
                <Link to="/fees-rates/crypto-fees-management">
                  <Button  className="flex items-center gap-2">
                    <span>Advanced Management</span>
                  </Button>
                </Link>
                <Link to="/fees-rates/price-markdown">
                  <Button  className="flex items-center gap-2">
                    <span>Adjust Price Markdown</span>
                  </Button>
                </Link>
                <Link to="/fees-rates/add-crypto-fee">
                  <Button className="flex items-center gap-2">
                    <span>Add New Fee</span>
                  </Button>
                </Link>
              </div>
            </div>
            
            {loading ? (
              <div className="flex items-center justify-center w-full h-32">
                <svg className="animate-spin h-8 w-8 text-green-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center w-full h-32 text-red-500">
                {error}
              </div>
            ) : (
              <DataTable columns={columns} data={fees || []} />
            )}
          </div>
        </TabsContent>

        <TabsContent value="onramp-rate" className="mt-6">
          <LiveRateCard side="onramp" />
        </TabsContent>

        <TabsContent value="offramp-rate" className="mt-6">
          <LiveRateCard side="offramp" />
        </TabsContent>
      </Tabs>
    </div>
  );
}