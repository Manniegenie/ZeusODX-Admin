import type { AuditEntry } from '../types/storefront';

/** One audit log entry in words, for the desk history and the audit log. */
export function describeAudit(e: AuditEntry): string {
  const d = (e.details || {}) as Record<string, unknown>;
  switch (e.action) {
    case 'desk.status': return `Status ${String(d.from ?? '?')} → ${String(d.status)}`;
    case 'desk.update': return `Changed ${Object.keys(d).join(', ')}`;
    case 'desk.note': return `Note: ${String(d.text ?? '')}`;
    case 'desk.noteDelete': return `Deleted note: ${String(d.text ?? '')}`;
    case 'desk.flags': return `Flags: ${((d.to as string[]) || []).join(', ') || 'none'}`;
    case 'desk.specialRate': return d.marginNgn !== undefined ? `Storefront margin ₦${String(d.marginNgn)} per $1 below Obiex${d.from !== null && d.from !== undefined ? ` (was ₦${String(d.from)})` : ''}${d.expiresAt ? `, until ${new Date(String(d.expiresAt)).toLocaleDateString('en-GB')}` : ''}` : `Storefront rate ₦${String(d.ngnPerUsd)}/$1${d.from ? ` (was ₦${String(d.from)})` : ''}`;
    case 'desk.specialRateRemoved': return `Removed Storefront rate (was ₦${String(d.from)}${Number(d.from) < 500 ? ' margin' : '/$1'})`;
    case 'desk.message': return `Messaged owner: ${String(d.title ?? '')}`;
    case 'selfRate.approve': return 'Approved Self rate';
    case 'selfRate.reject': return 'Rejected Self rate';
    case 'sale.resolve': return `Resolved ${e.target}: ${String(d.outcome ?? '')}`;
    case 'alert.ack': return `Acknowledged ${String(d.type ?? 'alert')} on ${e.target}`;
    case 'block.add': return `Blocked ${e.target}`;
    case 'block.lift': return `Lifted block on ${e.target}`;
    case 'settings.update': return `Platform: ${Object.entries(d).map(([k, v]) => `${k} = ${Array.isArray(v) ? v.join(' ') || 'none' : String(v)}`).join('; ')}`;
    case 'export.sales': return 'Exported sales CSV';
    case 'export.desks': return 'Exported desks CSV';
    default: return e.action;
  }
}

