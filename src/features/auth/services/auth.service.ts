import axios from '@/core/services/axios';
import type { LoginCredentials, RegisterCredentials, ResetPasswordCredentials } from '@/core/types/auth.types';

const BASE_URL = import.meta.env.VITE_BASE_URL;

class AuthService {

  async login(credentials: LoginCredentials) {
    try {
      // Only include twoFAToken if it has a value
      const payload: any = {
        email: credentials.email,
        passwordPin: credentials.passwordPin,
      };

      if (credentials.twoFAToken && credentials.twoFAToken.trim() !== '') {
        payload.twoFAToken = credentials.twoFAToken;
      }

      const response = await axios.post(`${BASE_URL}/adminsignin/signin`, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    } catch (error: any) {
      // Handle validation errors (400 status)
      if (error.response?.status === 400 && error.response?.data?.errors) {
        const validationErrors = error.response.data.errors;
        const firstError = Array.isArray(validationErrors) ? validationErrors[0] : validationErrors;
        const errorMessage = firstError?.msg || firstError?.message || error.response?.data?.message || 'Validation failed';
        
        console.error('Login validation error:', {
          status: error.response.status,
          errors: validationErrors,
          message: errorMessage
        });
        
        throw new Error(errorMessage);
      }
      
      // Handle different error response formats
      const errorMessage = 
        error.response?.data?.message || 
        error.response?.data?.error || 
        error.message || 
        'Login failed';
      
      console.error('Login error:', {
        status: error.response?.status,
        data: error.response?.data,
        message: errorMessage
      });
      
      throw new Error(errorMessage);
    }
  }

  async register(credentials: RegisterCredentials) {
    const response = await fetch(`${BASE_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      throw new Error('Registration failed');
    }

    return response.json();
  }

  async resetPassword(credentials: ResetPasswordCredentials) {
    const response = await fetch(`${BASE_URL}/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      throw new Error('Password reset failed');
    }

    return response.json();
  }

  async logout() {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await fetch(`${BASE_URL}/adminsignin/logout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });
      } catch (error) {
        // Optionally handle error (e.g., log or show message)
      }
    }
    localStorage.removeItem('token');
  }
}

export const authService = new AuthService();