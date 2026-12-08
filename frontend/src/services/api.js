
const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  if (!BASE) throw new Error('API is not configured. Set VITE_API_BASE_URL in frontend/.env.');

  const response = await fetch(`${BASE}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const getMenu = () => request('/api/menu');

export const createOrder = (payload) =>
  request('/api/orders', { method: 'POST', body: JSON.stringify(payload) });

export const getOrder = (id) =>
  request(`/api/orders?id=${encodeURIComponent(id)}`);

export const getAdminOrders = (pin) =>
  request(`/api/admin/orders?pin=${encodeURIComponent(pin)}`);

export const updateOrder = (pin, orderId, status) =>
  request('/api/admin/orders', {
    method: 'PATCH',
    body: JSON.stringify({ pin, orderId, status })
  });

export const getAdminMenu = (pin) =>
  request(`/api/admin/menu?pin=${encodeURIComponent(pin)}`);

export const addMenu = (pin, item) =>
  request('/api/admin/menu', {
    method: 'POST',
    body: JSON.stringify({ ...item, pin })
  });

export const editMenu = (pin, item) =>
  request('/api/admin/menu', {
    method: 'PATCH',
    body: JSON.stringify({ ...item, pin })
  });

export const deleteMenu = (pin, id) =>
  request('/api/admin/menu', {
    method: 'DELETE',
    body: JSON.stringify({ pin, id })
  });
