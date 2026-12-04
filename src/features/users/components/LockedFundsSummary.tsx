import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { getLocksSummary, type LocksSummary } from '../services/lockFundsService';

const fmtAmount = (n: number, currency: string) =>
  currency === 'NGNZ'
    ? `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`
    : `${Number(n).toLocaleString('en-US', { maximumFractionDigits: 8 })} ${currency}`;

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

// Platform Stats card (super admins): who has locked funds, how much per
// coin, and when they unlock. "Manage" opens that user's Lock Funds page.
export function LockedFundsSummary() {
  const navigate = useNavigate();
  const [data, setData] = useState<LocksSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setData(await getLocksSummary());
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not load locked funds');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-orange-600" />
            Locked Funds
          </CardTitle>
          <CardDescription>
            Balances under an active lock. They still count in wallet balances above but can't be spent until they unlock.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading} className="shrink-0">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <p className="text-sm text-red-600">{error}</p>}

        {data && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Stat label="Users with locks" value={data.usersWithLocks.toLocaleString()} />
              <Stat label="Active locks" value={data.activeLocks.toLocaleString()} />
              <Stat label="Next unlock" value={fmtDate(data.nextReleaseAt)} />
              <Stat
                label="Locked NGNZ"
                value={fmtAmount(data.byCoin.find((c) => c.currency === 'NGNZ')?.amount || 0, 'NGNZ')}
              />
            </div>

            {data.byCoin.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {data.byCoin.map((c) => (
                  <span
                    key={c.currency}
                    className="text-xs rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-orange-800"
                  >
                    {fmtAmount(c.amount, c.currency)} · {c.users} user{c.users === 1 ? '' : 's'}
                  </span>
                ))}
              </div>
            )}

            {data.users.length === 0 ? (
              <p className="text-sm text-gray-500">No users have locked funds.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="py-2 pr-4 font-medium">User</th>
                      <th className="py-2 pr-4 font-medium">Locked</th>
                      <th className="py-2 pr-4 font-medium">Next unlock</th>
                      <th className="py-2 pr-4 font-medium">Locked by</th>
                      <th className="py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {data.users.map((u) => (
                      <tr key={u.userId} className="border-b last:border-0 align-top">
                        <td className="py-2 pr-4">
                          <div className="font-medium text-gray-900">{u.username ? `@${u.username}` : '—'}</div>
                          <div className="text-xs text-gray-500">{u.email}</div>
                        </td>
                        <td className="py-2 pr-4 tabular-nums">
                          {u.locks.map((l) => (
                            <div key={l._id}>
                              {fmtAmount(l.amount, l.currency)}
                              <span className="text-xs text-gray-500"> · {l.durationMonths} mo, until {fmtDate(l.releaseAt)}</span>
                            </div>
                          ))}
                        </td>
                        <td className="py-2 pr-4 whitespace-nowrap">{fmtDate(u.nextReleaseAt)}</td>
                        <td className="py-2 pr-4 text-xs text-gray-500">
                          {[...new Set(u.locks.map((l) => l.lockedBy).filter(Boolean))].join(', ') || '—'}
                        </td>
                        <td className="py-2 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              navigate('/user-management/lock-funds', {
                                state: { user: { _id: u.userId, email: u.email } },
                              })
                            }
                          >
                            Manage
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-semibold text-gray-900 tabular-nums">{value}</p>
    </div>
  );
}
