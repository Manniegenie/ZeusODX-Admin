import axios from '@/core/services/axios';
import type {
  CreateAdminPayload,
  CreateAdminResponse,
  GetAdminsResponse,
  ResetAdmin2FAPayload,
  ResetAdmin2FAResponse,
  DeleteAdminPayload,
  DeleteAdminResponse
} from '../types/admin.types';

const BASE_URL = import.meta.env.VITE_BASE_URL;

export const adminService = {
  // twoFAToken: the creating super admin's current authenticator code
  async createAdmin(payload: CreateAdminPayload, twoFAToken: string): Promise<CreateAdminResponse> {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${BASE_URL}/admin/register`, payload, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
        'X-2FA-Token': twoFAToken,
      },
    });
    return response.data;
  },

  async getAllAdmins(): Promise<GetAdminsResponse> {
    const token = localStorage.getItem('token');
    const response = await axios.get(`${BASE_URL}/admin/register`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    });
    return response.data;
  },

  // Removes the admin's authenticator and emails them a new one-time setup link.
  async resetAdmin2FA(payload: ResetAdmin2FAPayload, twoFAToken: string): Promise<ResetAdmin2FAResponse> {
    const token = localStorage.getItem('token');
    const response = await axios.post(`${BASE_URL}/admin-2fa/manage/disable-2fa`, payload, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
        'X-2FA-Token': twoFAToken,
      },
    });
    return response.data;
  },

  async deleteAdmin(adminId: string, payload: Omit<DeleteAdminPayload, 'adminId'>, twoFAToken: string): Promise<DeleteAdminResponse> {
    const token = localStorage.getItem('token');
    const response = await axios.delete(`${BASE_URL}/admin/register/${adminId}`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
        'X-2FA-Token': twoFAToken,
      },
      data: payload,
    });
    return response.data;
  },
};
