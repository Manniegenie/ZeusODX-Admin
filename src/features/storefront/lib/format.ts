import { useSelector } from 'react-redux';
import type { RootState } from '@/core/store/store';

export const naira = (n: number | null | undefined) =>
  n === null || n === undefined ? '—' : `₦${Number(n).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const nairaShort = (n: number | null | undefined) =>
  n === null || n === undefined ? '—' : `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 0 })}`;

export const when = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export const phone = (waId: string | null | undefined) => (waId ? `+${waId}` : '—');

/** Changes are super admin only on the server; hide the buttons for everyone else. */
export function useIsSuperAdmin(): boolean {
  const { user } = useSelector((state: RootState) => state.auth);
  return user?.role === 'super_admin';
}
