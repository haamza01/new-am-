import type { Category, MenuItem } from '../types/menu';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'am_gallery_admin_token';

export function getAdminToken() { return sessionStorage.getItem(TOKEN_KEY) || ''; }
export function hasAdminToken() { return Boolean(getAdminToken()); }
export function clearAdminToken() { sessionStorage.removeItem(TOKEN_KEY); }

async function request<T>(path: string, init: RequestInit = {}, authenticated = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (authenticated) {
    const token = getAdminToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && authenticated) clearAdminToken();
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export const api = {
  getMenu: () => request<{ items: MenuItem[]; categories: Category[] }>('/api/menu'),
  async login(pin: string) {
    const data = await request<{ token: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ pin }) });
    sessionStorage.setItem(TOKEN_KEY, data.token);
  },
  verify: () => request<{ valid: boolean }>('/api/auth/verify', {}, true),
  logout: clearAdminToken,
  createItem: (item: MenuItem) => request<MenuItem>('/api/menu-items', { method: 'POST', body: JSON.stringify(item) }, true),
  updateItem: (id: string, updates: Partial<MenuItem>) => request<MenuItem>(`/api/menu-items/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(updates) }, true),
  deleteItem: (id: string) => request<void>(`/api/menu-items/${encodeURIComponent(id)}`, { method: 'DELETE' }, true),
  reorderItems: (items: MenuItem[]) => request<MenuItem[]>('/api/menu-items/reorder', { method: 'PUT', body: JSON.stringify({ ids: items.map(x => x.id) }) }, true),
  createCategory: (category: Category) => request<Category>('/api/categories', { method: 'POST', body: JSON.stringify(category) }, true),
  updateCategory: (id: string, updates: Partial<Category>) => request<Category>(`/api/categories/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(updates) }, true),
  deleteCategory: (id: string, moveTo?: string) => request<void>(`/api/categories/${encodeURIComponent(id)}${moveTo ? `?moveTo=${encodeURIComponent(moveTo)}` : ''}`, { method: 'DELETE' }, true),
  reorderCategories: (categories: Category[]) => request<Category[]>('/api/categories/reorder', { method: 'PUT', body: JSON.stringify({ ids: categories.map(x => x.id) }) }, true),
  importMenu: (data: { items: MenuItem[]; categories: Category[] }) => request<{ items: MenuItem[]; categories: Category[] }>('/api/menu/import', { method: 'PUT', body: JSON.stringify(data) }, true),
  resetMenu: () => request<{ items: MenuItem[]; categories: Category[] }>('/api/menu/reset', { method: 'POST' }, true),
};

export { API_BASE };
