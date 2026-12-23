import axios from '@/core/services/axios';
import type {
  AdminNote, Alert, AlertType, ApplicationRow, AuditEntry, Block, BlockKind, Desk, DeskCustomer, DeskDetail, DeskUpdate,
  Lookup, Overview, Paged, PlatformSettings, ResolveOutcome, RiskFlag, Sale, SaleDetail, SaleStatus, SelfRateChecks,
  SettingKey, Summary, Ticket, TicketDetail, TicketKind,
} from '../types/storefront';

// ZeusODX-server: adminRoutes/storefront.js
const API = '/admin/storefront';

/** The server's error message, for toasts. */
export function errorMessage(err: unknown, fallback = 'Something went wrong.'): string {
  const e = err as { response?: { data?: { error?: string; message?: string } }; message?: string };
  return e?.response?.data?.error || e?.response?.data?.message || e?.message || fallback;
}

function qs(params: Record<string, string | number | undefined | null>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') q.append(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

export const StorefrontService = {
  async summary(): Promise<Summary> {
    const { data } = await axios.get(`${API}/summary`);
    return data.data;
  },

  async desks(params: { search?: string; rateMode?: string; status?: string; selfRate?: string; flag?: string; page?: number; limit?: number }): Promise<Paged<Desk>> {
    const { data } = await axios.get(`${API}/desks${qs(params)}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.desks };
  },

  async desk(slug: string): Promise<DeskDetail> {
    const { data } = await axios.get(`${API}/desks/${encodeURIComponent(slug)}`);
    return data.data;
  },

  async updateDesk(slug: string, update: DeskUpdate): Promise<Desk> {
    const { data } = await axios.patch(`${API}/desks/${encodeURIComponent(slug)}`, update);
    return data.data;
  },

  async applications(status: 'PENDING' | 'APPROVED' | 'REJECTED' = 'PENDING'): Promise<ApplicationRow[]> {
    const { data } = await axios.get(`${API}/self-rate/applications${qs({ status })}`);
    return data.data;
  },

  async recheck(slug: string): Promise<SelfRateChecks> {
    const { data } = await axios.post(`${API}/desks/${encodeURIComponent(slug)}/self-rate/recheck`);
    return data.data;
  },

  async approve(slug: string, body: { payoutLimitNgn: number; feePct?: number; feeMinNgn?: number; feeMaxNgn?: number }): Promise<Desk> {
    const { data } = await axios.post(`${API}/desks/${encodeURIComponent(slug)}/self-rate/approve`, body);
    return data.data;
  },

  async reject(slug: string, reason: string): Promise<Desk> {
    const { data } = await axios.post(`${API}/desks/${encodeURIComponent(slug)}/self-rate/reject`, { reason });
    return data.data;
  },

  async sales(params: { status?: SaleStatus | 'all'; slug?: string; search?: string; page?: number; limit?: number }): Promise<Paged<Sale>> {
    const { data } = await axios.get(`${API}/sales${qs(params)}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.sales };
  },

  async sale(reference: string): Promise<SaleDetail> {
    const { data } = await axios.get(`${API}/sales/${encodeURIComponent(reference)}`);
    return data.data;
  },

  async approvePay(reference: string, reason: string): Promise<Sale> {
    const { data } = await axios.post(`${API}/sales/${encodeURIComponent(reference)}/approve-pay`, { reason });
    return data.data;
  },

  async resolve(reference: string, outcome: ResolveOutcome, note: string, checkedProvider?: boolean): Promise<Sale> {
    const { data } = await axios.post(`${API}/sales/${encodeURIComponent(reference)}/resolve`, { outcome, note, checkedProvider });
    return data.data;
  },

  // ── Overview and exports ──
  async overview(days: 7 | 30 | 90): Promise<Overview> {
    const { data } = await axios.get(`${API}/overview${qs({ days })}`);
    return data.data;
  },

  /** Downloads a CSV through the authenticated client and saves it. */
  async download(kind: 'sales' | 'desks', params: { from?: string; to?: string; status?: string; slug?: string } = {}): Promise<void> {
    const res = await axios.get(`${API}/exports/${kind}.csv${qs(params)}`, { responseType: 'blob' });
    const name = /filename="([^"]+)"/.exec(res.headers['content-disposition'] || '')?.[1] || `storefront-${kind}.csv`;
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  },

  // ── Desk operations ──
  async deskCustomers(slug: string, params: { search?: string; page?: number; limit?: number }): Promise<Paged<DeskCustomer>> {
    const { data } = await axios.get(`${API}/desks/${encodeURIComponent(slug)}/customers${qs(params)}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.customers };
  },

  async deskHistory(slug: string, page = 1): Promise<Paged<AuditEntry>> {
    const { data } = await axios.get(`${API}/desks/${encodeURIComponent(slug)}/history${qs({ page, limit: 25 })}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.entries };
  },

  async addNote(slug: string, text: string): Promise<AdminNote[]> {
    const { data } = await axios.post(`${API}/desks/${encodeURIComponent(slug)}/notes`, { text });
    return data.data;
  },

  async deleteNote(slug: string, noteId: string): Promise<AdminNote[]> {
    const { data } = await axios.delete(`${API}/desks/${encodeURIComponent(slug)}/notes/${noteId}`);
    return data.data;
  },

  async setFlags(slug: string, flags: RiskFlag[]): Promise<RiskFlag[]> {
    const { data } = await axios.put(`${API}/desks/${encodeURIComponent(slug)}/flags`, { flags });
    return data.data;
  },

  async setSpecialRate(slug: string, body: { ngnPerUsd: number; reason: string; expiresAt?: string }): Promise<void> {
    await axios.put(`${API}/desks/${encodeURIComponent(slug)}/special-rate`, body);
  },

  async removeSpecialRate(slug: string, reason: string): Promise<void> {
    await axios.delete(`${API}/desks/${encodeURIComponent(slug)}/special-rate`, { data: { reason } });
  },

  async messageOwner(slug: string, title: string, body: string): Promise<void> {
    await axios.post(`${API}/desks/${encodeURIComponent(slug)}/message`, { title, body });
  },

  // ── Customers and compliance ──
  async lookup(q: string): Promise<Lookup> {
    const { data } = await axios.get(`${API}/customers/lookup${qs({ q })}`);
    return data.data;
  },

  async blocks(params: { kind?: BlockKind | 'all'; active?: boolean; search?: string; page?: number }): Promise<Paged<Block>> {
    const { data } = await axios.get(`${API}/blocks${qs({ ...params, active: params.active === false ? 'false' : undefined, limit: 25 })}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.blocks };
  },

  async addBlock(kind: BlockKind, value: string, reason: string): Promise<Block> {
    const { data } = await axios.post(`${API}/blocks`, { kind, value, reason });
    return data.data;
  },

  async liftBlock(id: string, reason: string): Promise<Block> {
    const { data } = await axios.delete(`${API}/blocks/${id}`, { data: { reason } });
    return data.data;
  },

  async alerts(params: { status?: 'OPEN' | 'ACKNOWLEDGED' | 'all'; type?: AlertType | 'all'; page?: number }): Promise<Paged<Alert>> {
    const { data } = await axios.get(`${API}/alerts${qs({ ...params, status: params.status === 'all' ? 'all' : params.status, limit: 25 })}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.alerts };
  },

  async ackAlert(id: string, note: string): Promise<Alert> {
    const { data } = await axios.post(`${API}/alerts/${id}/ack`, { note });
    return data.data;
  },

  // ── Support ──
  async tickets(params: { status?: 'OPEN' | 'RESOLVED' | 'all'; kind?: TicketKind | 'all'; slug?: string; search?: string; page?: number }): Promise<Paged<Ticket>> {
    const { data } = await axios.get(`${API}/tickets${qs({ ...params, status: params.status === 'all' ? 'all' : params.status, limit: 25 })}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.tickets };
  },

  async ticket(reference: string): Promise<TicketDetail> {
    const { data } = await axios.get(`${API}/tickets/${encodeURIComponent(reference)}`);
    return data.data;
  },

  async replyTicket(reference: string, message: string): Promise<Ticket> {
    const { data } = await axios.post(`${API}/tickets/${encodeURIComponent(reference)}/reply`, { message });
    return data.data;
  },

  async resolveTicket(reference: string, note: string, message?: string): Promise<Ticket> {
    const { data } = await axios.post(`${API}/tickets/${encodeURIComponent(reference)}/resolve`, { note, message });
    return data.data;
  },

  // ── Platform ──
  async settings(): Promise<PlatformSettings> {
    const { data } = await axios.get(`${API}/settings`);
    return data.data;
  },

  async updateSettings(patch: {
    killSwitch?: { selling?: boolean; payouts?: boolean; message?: string | null };
    disabledPairs?: string[];
    values?: Partial<Record<SettingKey, number | null>>;
  }): Promise<PlatformSettings> {
    const { data } = await axios.put(`${API}/settings`, patch);
    return data.data;
  },

  async audit(params: { action?: string; slug?: string; by?: string; page?: number }): Promise<Paged<AuditEntry>> {
    const { data } = await axios.get(`${API}/audit${qs({ ...params, limit: 50 })}`);
    return { page: data.data.page, limit: data.data.limit, total: data.data.total, items: data.data.entries };
  },
};
