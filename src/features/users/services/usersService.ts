import axios from '@/core/services/axios';
import type { UsersSummaryResponse, RemovePasswordResponse, FetchWalletsResponse, DeductBalanceResponse, CompleteUserSummaryResponse } from '@/features/users/types/userApi.types';

const BASE_URL = import.meta.env.VITE_BASE_URL;

export async function getUsersSummary(params?: Record<string, string | number | boolean>) : Promise<UsersSummaryResponse> {
  const token = localStorage.getItem('token');
  const res = await axios.get(`${BASE_URL}/usermanagement/users/summary`, {
    params,
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data as UsersSummaryResponse;
}

export async function getUsers(params?: Record<string, string | number | boolean>) : Promise<import('../types/user').GetUsersResponse> {
  const token = localStorage.getItem('token');
  const res = await axios.get(`${BASE_URL}/usermanagement/users`, {
    params,
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data as import('../types/user').GetUsersResponse;
}

export async function deleteUser(email: string, twoFAToken?: string) : Promise<{ success: boolean; message: string; deletedUser: { email: string; _id: string } }> {
  const token = localStorage.getItem('token');
  const res = await axios.delete(`${BASE_URL}/deleteuser/user`, {
    data: { email },
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data;
}

export async function resetUserPin(email: string, twoFAToken: string, force = false) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${import.meta.env.VITE_BASE_URL}/usermanagement/users/reset-pin`, { email, ...(force ? { force: true } : {}) }, {
    headers: { Authorization: token ? `Bearer ${token}` : undefined, 'X-2FA-Token': twoFAToken },
  });
  return res.data;
}

export async function removePasswordPin(email: string, twoFAToken: string, force = false) : Promise<RemovePasswordResponse> {
  const token = localStorage.getItem('token');
  const res = await axios.patch(`${BASE_URL}/delete-pin/remove-passwordpin`, { email, ...(force ? { force: true } : {}) }, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      'X-2FA-Token': twoFAToken,
    },
  });
  return res.data as RemovePasswordResponse;
}

export async function fetchUserWallets(email: string) : Promise<FetchWalletsResponse> {
  const token = localStorage.getItem('token');
  // For now, let's use a simpler approach that matches your backend pattern
  // You'll need to create this endpoint on your backend: GET /admin/users/wallets?email=user@example.com
  const res = await axios.get(`${BASE_URL}/admin/users/wallets`, {
    params: { email },
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data as FetchWalletsResponse;
}

export async function deductBalance(email: string, currency: string, amount: number, twoFAToken?: string) : Promise<DeductBalanceResponse> {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/pending/deduct`, { email, currency, amount }, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data as DeductBalanceResponse;
}

export async function regenerateWalletsByPhone(identifier: string, tokens: string[], force = false, twoFAToken?: string) {
  const token = localStorage.getItem('token');
  const isEmail = identifier.includes('@');
  const payload = isEmail
    ? { email: identifier, tokens, force }
    : { phonenumber: identifier, tokens, force };
  const res = await axios.patch(`${BASE_URL}/updateuseraddress/regenerate-by-phone`, payload, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data;
}

export async function generateWalletsByPhone(phonenumber: string, force = false) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/updateuseraddress/generate-wallets-by-phone`, { phonenumber, force }, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data;
}

export async function generateWalletsByEmail(email: string, force = false, twoFAToken?: string) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/updateuseraddress/generate-wallets-by-phone`, { email, force }, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data;
}

export async function statusByPhone(phonenumber: string) {
  const token = localStorage.getItem('token');
  const res = await axios.get(`${BASE_URL}/updateuseraddress/status-by-phone`, {
    params: { phonenumber },
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data;
}

export async function statusByEmail(email: string) {
  const token = localStorage.getItem('token');
  const res = await axios.get(`${BASE_URL}/updateuseraddress/status-by-phone`, {
    params: { email },
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data;
}

export async function getCompleteUserSummary(email: string): Promise<CompleteUserSummaryResponse> {
  const token = localStorage.getItem('token');
  const res = await axios.get(`${BASE_URL}/usermanagement/summary`, {
    params: { email },
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data as CompleteUserSummaryResponse;
}

export async function getUserTransactions(email: string) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/fetch/transactions-by-email`,
    { email },
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    }
  );
  return res.data;
}

export async function blockUser(email: string, reason?: string) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/blockuser/block`,
    { email, reason },
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    }
  );
  return res.data;
}

export async function unblockUser(email: string) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/blockuser/unblock`,
    { email },
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    }
  );
  return res.data;
}

export async function checkUserBlocked(email: string) {
  const token = localStorage.getItem('token');
  const res = await axios.get(`${BASE_URL}/blockuser/check`,
    {
      params: { email },
      headers: {
        Authorization: token ? `Bearer ${token}` : undefined,
      },
    }
  );
  return res.data;
}

// Admin-granted temporary exception to the daily/monthly KYC spending caps
// (external transfer, NGNZ withdrawal, internal transfer). Does not bypass
// KYC level requirements — only the naira ceiling on top of that. Covers both
// a custom-duration/reason grant and a quick "reset daily limit" (omit reason,
// backend defaults to 24h with a generic audit note).
export async function grantKycLimitBypass(userId: string, durationHours: number, reason?: string, twoFAToken?: string) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/usermanagement/users/${userId}/kyc-limit-bypass`, { durationHours, reason }, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data;
}

export async function revokeKycLimitBypass(userId: string, twoFAToken?: string) {
  const token = localStorage.getItem('token');
  const res = await axios.delete(`${BASE_URL}/usermanagement/users/${userId}/kyc-limit-bypass`, {
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data;
}

export async function getKycLimitBypassStatus(userId: string) {
  const token = localStorage.getItem('token');
  const res = await axios.get(`${BASE_URL}/usermanagement/users/${userId}/kyc-limit-bypass`, {
    headers: {
      Authorization: token ? `Bearer ${token}` : undefined,
    },
  });
  return res.data;
}

// Admin override to change a user's email address. Requires 2FA. Resets the
// user's emailVerified status - they must re-verify the new address through
// the app's normal flow before it counts toward KYC.
export async function changeUserEmail(userId: string, newEmail: string, reason: string, twoFAToken?: string) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/usermanagement/users/${userId}/email`, { newEmail, reason }, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data;
}

export async function changeUserName(
  userId: string,
  firstname: string,
  middlename: string,
  lastname: string,
  reason: string,
  twoFAToken?: string
) {
  const token = localStorage.getItem('token');
  const res = await axios.post(`${BASE_URL}/usermanagement/users/${userId}/name`, { firstname, middlename, lastname, reason }, {
    headers: {
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : undefined,
      ...(twoFAToken ? { 'X-2FA-Token': twoFAToken } : {}),
    },
  });
  return res.data;
}

export default { getUsersSummary, removePasswordPin, fetchUserWallets, deductBalance, getCompleteUserSummary, getUserTransactions, blockUser, unblockUser, checkUserBlocked };