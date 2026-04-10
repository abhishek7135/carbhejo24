import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
const STORAGE_KEY = 'carbhejo.accessToken';

let accessToken = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(STORAGE_KEY, token);
  } else {
    window.localStorage.removeItem(STORAGE_KEY);
  }
};

export const getAccessToken = () => accessToken;

export const getApiErrorMessage = (error: unknown, fallback = 'Something went wrong. Please try again.') => {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.error?.message || error.response?.data?.message || error.message || fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original?._retry) {
      original._retry = true;
      try {
        const refresh = await api.post('/auth/refresh');
        setAccessToken(refresh.data.accessToken);
        original.headers.Authorization = `Bearer ${refresh.data.accessToken}`;
        return api(original);
      } catch (_refreshError) {
        setAccessToken(null);
      }
    }
    return Promise.reject(error);
  },
);

export const endpoints = {
  public: {
    contact: (payload: unknown) => api.post('/public/contact', payload).then((res) => res.data),
  },
  auth: {
    register: (payload: unknown) => api.post('/auth/register', payload).then((res) => res.data),
    login: (payload: unknown) => api.post('/auth/login', payload).then((res) => res.data),
    verifyOtp: (payload: unknown) => api.post('/auth/verify-otp', payload).then((res) => res.data),
    forgotPassword: (payload: unknown) => api.post('/auth/forgot-password', payload).then((res) => res.data),
    resetPassword: (payload: unknown) => api.post('/auth/reset-password', payload).then((res) => res.data),
    me: () => api.get('/auth/me').then((res) => res.data),
    logout: () => api.post('/auth/logout').then((res) => res.data),
    invitation: (token: string) => api.get(`/auth/invitation/${token}`).then((res) => res.data),
    acceptInvitation: (payload: unknown) => api.post('/auth/accept-invitation', payload).then((res) => res.data),
  },
  users: {
    list: (params?: Record<string, unknown>) => api.get('/users', { params }).then((res) => res.data),
    update: (id: string, payload: unknown) => api.patch(`/users/${id}`, payload).then((res) => res.data),
    profile: (payload: unknown) => api.patch('/users/me/profile', payload).then((res) => res.data),
    invitations: (params?: Record<string, unknown>) => api.get('/users/invitations', { params }).then((res) => res.data),
    invite: (payload: unknown) => api.post('/users/invitations', payload).then((res) => res.data),
  },
  companies: {
    list: (params?: Record<string, unknown>) => api.get('/companies', { params }).then((res) => res.data),
    update: (id: string, payload: unknown) => api.patch(`/companies/${id}`, payload).then((res) => res.data),
  },
  customers: {
    list: (params?: Record<string, unknown>) => api.get('/customers', { params }).then((res) => res.data),
    create: (payload: unknown) => api.post('/customers', payload).then((res) => res.data),
  },
  carriers: {
    list: (params?: Record<string, unknown>) => api.get('/carriers', { params }).then((res) => res.data),
    create: (payload: unknown) => api.post('/carriers', payload).then((res) => res.data),
    update: (id: string, payload: unknown) => api.patch(`/carriers/${id}`, payload).then((res) => res.data),
    match: (payload: unknown) => api.post('/carriers/match', payload).then((res) => res.data),
  },
  quotes: {
    list: (params?: Record<string, unknown>) => api.get('/quotes', { params }).then((res) => res.data),
    estimate: (payload: unknown) => api.post('/quotes/estimate', payload).then((res) => res.data),
    create: (payload: unknown) => api.post('/quotes', payload).then((res) => res.data),
    detail: (id: string) => api.get(`/quotes/${id}`).then((res) => res.data),
    update: (id: string, payload: unknown) => api.patch(`/quotes/${id}`, payload).then((res) => res.data),
    status: (id: string, payload: unknown) => api.post(`/quotes/${id}/status`, payload).then((res) => res.data),
    convert: (id: string) => api.post(`/quotes/${id}/convert`).then((res) => res.data),
  },
  orders: {
    list: (params?: Record<string, unknown>) => api.get('/orders', { params }).then((res) => res.data),
    create: (payload: unknown) => api.post('/orders', payload).then((res) => res.data),
    detail: (id: string) => api.get(`/orders/${id}`).then((res) => res.data),
    update: (id: string, payload: unknown) => api.patch(`/orders/${id}`, payload).then((res) => res.data),
    status: (id: string, payload: unknown) => api.post(`/orders/${id}/status`, payload).then((res) => res.data),
    assignCarrier: (id: string, payload: unknown) => api.post(`/orders/${id}/assign-carrier`, payload).then((res) => res.data),
  },
  documents: {
    list: (params?: Record<string, unknown>) => api.get('/documents', { params }).then((res) => res.data),
    upload: (payload: FormData, onUploadProgress?: (progress: number) => void) =>
      api.post('/documents/upload', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (event) => {
          if (event.total) onUploadProgress?.(Math.round((event.loaded / event.total) * 100));
        },
      }).then((res) => res.data),
    generateInvoice: (orderId: string) => api.post(`/documents/generate/invoice/${orderId}`).then((res) => res.data),
    generateBol: (orderId: string) => api.post(`/documents/generate/bol/${orderId}`).then((res) => res.data),
    delete: (id: string) => api.delete(`/documents/${id}`).then((res) => res.data),
  },
  notifications: {
    list: (params?: Record<string, unknown>) => api.get('/notifications', { params }).then((res) => res.data),
    read: (id: string) => api.post(`/notifications/${id}/read`).then((res) => res.data),
    readAll: () => api.post('/notifications/read-all').then((res) => res.data),
  },
  messages: {
    list: (params?: Record<string, unknown>) => api.get('/messages', { params }).then((res) => res.data),
    create: (payload: unknown) => api.post('/messages', payload).then((res) => res.data),
  },
  analytics: {
    overview: () => api.get('/analytics/overview').then((res) => res.data),
  },
  settings: {
    list: (scope?: 'platform') => api.get('/settings', { params: scope ? { scope } : {} }).then((res) => res.data),
    save: (payload: unknown, scope?: 'platform') => api.put('/settings', payload, { params: scope ? { scope } : {} }).then((res) => res.data),
  },
  integrations: {
    vin: (vin: string) => api.get(`/integrations/vin/${vin}`).then((res) => res.data),
    addressSuggestions: (q: string) => api.get('/integrations/address-suggestions', { params: { q } }).then((res) => res.data),
    routeEstimate: (payload: unknown) => api.post('/integrations/route-estimate', payload).then((res) => res.data),
    paymentIntent: (payload: unknown) => api.post('/integrations/payments/intent', payload).then((res) => res.data),
  },
  audit: {
    list: (params?: Record<string, unknown>) => api.get('/audit', { params }).then((res) => res.data),
  },
};
