import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5050/api' : '/api'),
});

api.interceptors.request.use((config) => {
  let token = null;
  if (config.url.startsWith('/admin/')) {
    token = localStorage.getItem('admin_token');
  } else if (config.url.startsWith('/storefront/')) {
    token = localStorage.getItem('customer_token');
  } else {
    token = localStorage.getItem('merchant_token');
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const url = error.config.url;
      // Do not globally redirect if it's an auth endpoint (like login)
      if (url.startsWith('/auth/')) {
        return Promise.reject(error);
      }

      if (url.startsWith('/admin/')) {
        localStorage.removeItem('admin_token');
        if (window.location.pathname.startsWith('/admin')) {
          window.location.href = '/merchant/login';
        }
      } else if (url.startsWith('/storefront/')) {
        localStorage.removeItem('customer_token');
        // Let the storefront UI handle its own redirect
      } else {
        localStorage.removeItem('merchant_token');
        localStorage.removeItem('merchant_has_store');
        localStorage.removeItem('merchant_store_role');
        if (!window.location.pathname.startsWith('/store/') && !window.location.pathname.startsWith('/admin')) {
          window.location.href = '/';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
