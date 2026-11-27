const TOKEN_KEY = 'halal_admin_token';

export const adminToken = {
  get: () => {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  set: (t) => {
    try { localStorage.setItem(TOKEN_KEY, t); } catch { /* приватный режим */ }
  },
  clear: () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch { /* приватный режим */ }
  },
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, auth = false, form } = {}) {
  const headers = {};
  if (auth) {
    const t = adminToken.get();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: payload });
  } catch {
    throw new ApiError(0, 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.');
  }
  let data = null;
  try { data = await res.json(); } catch { /* пустой ответ */ }

  if (!res.ok) {
    if (auth && res.status === 401) adminToken.clear();
    throw new ApiError(res.status, data?.error || 'Не удалось выполнить запрос');
  }
  return data;
}

export const api = {
  config: () => request('/config'),
  categories: () => request('/categories'),
  products: () => request('/products'),
  reviews: () => request('/reviews'),
  addReview: (body) => request('/reviews', { method: 'POST', body }),
  createOrder: (body) => request('/orders', { method: 'POST', body }),

  admin: {
    login: (username, password) => request('/admin/login', { method: 'POST', body: { username, password } }),
    me: () => request('/admin/me', { auth: true }),
    upload: (file) => {
      const form = new FormData();
      form.append('image', file);
      return request('/admin/upload', { method: 'POST', auth: true, form });
    },
    products: () => request('/admin/products', { auth: true }),
    createProduct: (body) => request('/admin/products', { method: 'POST', auth: true, body }),
    updateProduct: (id, body) => request(`/admin/products/${id}`, { method: 'PUT', auth: true, body }),
    deleteProduct: (id) => request(`/admin/products/${id}`, { method: 'DELETE', auth: true }),
    categories: () => request('/admin/categories', { auth: true }),
    createCategory: (body) => request('/admin/categories', { method: 'POST', auth: true, body }),
    updateCategory: (id, body) => request(`/admin/categories/${id}`, { method: 'PUT', auth: true, body }),
    deleteCategory: (id) => request(`/admin/categories/${id}`, { method: 'DELETE', auth: true }),
    orders: (status = '') => request(`/admin/orders${status ? `?status=${status}` : ''}`, { auth: true }),
    setOrderStatus: (id, status) => request(`/admin/orders/${id}`, { method: 'PATCH', auth: true, body: { status } }),
    reviews: () => request('/admin/reviews', { auth: true }),
    setReviewApproved: (id, approved) => request(`/admin/reviews/${id}`, { method: 'PATCH', auth: true, body: { approved } }),
    deleteReview: (id) => request(`/admin/reviews/${id}`, { method: 'DELETE', auth: true }),
  },
};
