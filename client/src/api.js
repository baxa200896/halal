export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Сессия администратора хранится в HttpOnly-cookie. JavaScript её не видит,
// поэтому XSS на странице не сможет украсть токен и получить доступ к админке.
async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: payload,
      credentials: 'include',
    });
  } catch {
    throw new ApiError(0, 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.');
  }
  let data = null;
  try { data = await res.json(); } catch { /* пустой ответ */ }

  if (!res.ok) {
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
    logout: () => request('/admin/logout', { method: 'POST' }),
    me: () => request('/admin/me'),
    upload: (file) => {
      const form = new FormData();
      form.append('image', file);
      return request('/admin/upload', { method: 'POST', form });
    },
    products: () => request('/admin/products'),
    createProduct: (body) => request('/admin/products', { method: 'POST', body }),
    updateProduct: (id, body) => request(`/admin/products/${id}`, { method: 'PUT', body }),
    deleteProduct: (id) => request(`/admin/products/${id}`, { method: 'DELETE' }),
    categories: () => request('/admin/categories'),
    createCategory: (body) => request('/admin/categories', { method: 'POST', body }),
    updateCategory: (id, body) => request(`/admin/categories/${id}`, { method: 'PUT', body }),
    deleteCategory: (id) => request(`/admin/categories/${id}`, { method: 'DELETE' }),
    orders: (status = '') => request(`/admin/orders${status ? `?status=${status}` : ''}`),
    setOrderStatus: (id, status) => request(`/admin/orders/${id}`, { method: 'PATCH', body: { status } }),
    reviews: () => request('/admin/reviews'),
    setReviewApproved: (id, approved) => request(`/admin/reviews/${id}`, { method: 'PATCH', body: { approved } }),
    deleteReview: (id) => request(`/admin/reviews/${id}`, { method: 'DELETE' }),
  },
};
