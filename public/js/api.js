(function createStockFlowNamespace() {
  const tokenKey = 'stockflow-token';
  const themeKey = 'stockflow-theme';
  const fallbackImage = 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80';

  const getToken = () => localStorage.getItem(tokenKey);
  const setToken = (token) => localStorage.setItem(tokenKey, token);
  const clearToken = () => localStorage.removeItem(tokenKey);

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  })[character]);

  const formatMoney = (value) => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2
  }).format(Number(value || 0));

  const formatNumber = (value) => new Intl.NumberFormat('en-US').format(Number(value || 0));

  const formatDate = (value) => {
    if (!value) return 'Not available';
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    }).format(new Date(value));
  };

  const timeAgo = (value) => {
    const date = new Date(value);
    const seconds = Math.max(Math.floor((Date.now() - date.getTime()) / 1000), 0);
    const units = [
      ['year', 31536000],
      ['month', 2592000],
      ['day', 86400],
      ['hour', 3600],
      ['minute', 60]
    ];

    for (const [unit, unitSeconds] of units) {
      const amount = Math.floor(seconds / unitSeconds);
      if (amount >= 1) return `${amount} ${unit}${amount === 1 ? '' : 's'} ago`;
    }

    return 'Just now';
  };

  const debounce = (fn, delay = 300) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  };

  const qs = (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.set(key, value);
      }
    });
    const query = searchParams.toString();
    return query ? `?${query}` : '';
  };

  const getParam = (name) => new URLSearchParams(window.location.search).get(name);

  const productStatus = (product) => {
    if (!product) return 'IN STOCK';
    if (product.status) return product.status;
    if (Number(product.quantity) === 0) return 'OUT OF STOCK';
    if (Number(product.quantity) <= Number(product.minStock)) return 'LOW STOCK';
    return 'IN STOCK';
  };

  const productImage = (product) => product?.image || fallbackImage;

  const initials = (name = 'Admin') => name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'A';

  const setTheme = (theme, persist = true) => {
    const selectedTheme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = selectedTheme;
    if (persist) localStorage.setItem(themeKey, selectedTheme);
  };

  const initTheme = () => {
    setTheme(localStorage.getItem(themeKey) || 'light', false);
  };

  const apiFetch = async (path, options = {}) => {
    const headers = new Headers(options.headers || {});
    const token = getToken();

    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (options.body && !(options.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(path.startsWith('/api') ? path : `/api${path}`, {
      ...options,
      headers,
      body: options.body && !(options.body instanceof FormData) ? JSON.stringify(options.body) : options.body
    });

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json() : await response.text();

    if (!response.ok) {
      const error = new Error(payload?.message || 'Something went wrong. Please try again.');
      error.status = response.status;
      error.details = payload?.details;

      if (response.status === 401 && !options.skipAuthRedirect && !window.location.pathname.endsWith('index.html')) {
        clearToken();
        window.location.href = '/index.html';
      }

      throw error;
    }

    return payload;
  };

  const refreshIcons = () => {
    if (window.lucide) {
      window.lucide.createIcons({
        attrs: {
          width: 18,
          height: 18,
          'stroke-width': 2
        }
      });
    }
  };

  initTheme();

  window.StockFlow = {
    apiFetch,
    clearToken,
    debounce,
    escapeHtml,
    fallbackImage,
    formatDate,
    formatMoney,
    formatNumber,
    getParam,
    getToken,
    initials,
    productImage,
    productStatus,
    qs,
    refreshIcons,
    setTheme,
    setToken,
    themeKey,
    timeAgo
  };
})();
