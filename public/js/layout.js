(function buildLayout() {
  if (document.body.classList.contains('login-page')) {
    window.StockFlow.refreshIcons();
    return;
  }

  const { apiFetch, clearToken, escapeHtml, initials, productImage, productStatus, refreshIcons, setTheme } = window.StockFlow;
  const { statusBadge } = window.StockFlowUI;
  const token = window.StockFlow.getToken();

  if (!token) {
    window.location.href = '/index.html';
    return;
  }

  const page = document.body.dataset.page || '';
  const pageTitle = document.body.dataset.title || 'StockFlow';
  const pageSubtitle = document.body.dataset.subtitle || 'Inventory Management';
  let currentUser = null;

  const navItems = [
    ['dashboard', 'Dashboard', 'layout-dashboard', '/dashboard.html'],
    ['products', 'Products', 'package', '/products.html'],
    ['categories', 'Categories', 'tags', '/categories.html'],
    ['suppliers', 'Suppliers', 'truck', '/suppliers.html'],
    ['stock', 'Stock Management', 'arrow-left-right', '/stock.html'],
    ['history', 'Inventory History', 'history', '/history.html'],
    ['settings', 'Settings', 'settings', '/settings.html']
  ];

  const renderSidebar = () => {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;
    sidebar.className = 'sidebar';
    sidebar.innerHTML = `
      <a class="brand-mark" href="/dashboard.html">
        <span class="brand-icon"><i data-lucide="boxes"></i></span>
        <span>
          <strong>StockFlow</strong>
          <span>Inventory Management</span>
        </span>
      </a>
      <nav class="nav-list" aria-label="Main navigation">
        ${navItems.map(([key, label, icon, href]) => `
          <a class="nav-link ${page === key ? 'active' : ''}" href="${href}">
            <i data-lucide="${icon}"></i>
            <span>${label}</span>
          </a>
        `).join('')}
      </nav>
      <div class="sidebar-footer">
        <div class="admin-mini">
          <span class="avatar">${escapeHtml(initials(currentUser?.name || 'Admin'))}</span>
          <span>
            <strong>${escapeHtml(currentUser?.name || 'Admin')}</strong>
            <span>${escapeHtml(currentUser?.role || 'admin')}</span>
          </span>
        </div>
        <button class="sidebar-action" type="button" data-logout>
          <i data-lucide="log-out"></i>
          <span>Logout</span>
        </button>
      </div>
    `;
  };

  const renderHeader = () => {
    const header = document.getElementById('topbar');
    if (!header) return;
    header.className = 'topbar';
    header.innerHTML = `
      <button class="icon-button mobile-menu" type="button" aria-label="Open menu" data-menu-toggle><i data-lucide="menu"></i></button>
      <div class="topbar-title">
        <h1>${escapeHtml(pageTitle)}</h1>
        <p>${escapeHtml(pageSubtitle)}</p>
      </div>
      <form class="search-box" id="global-search-form">
        <i data-lucide="search"></i>
        <input id="global-search" type="search" placeholder="Search products..." autocomplete="off">
      </form>
      <div class="topbar-actions">
        <button class="icon-button" type="button" id="theme-toggle" aria-label="Toggle theme"><i data-lucide="moon"></i></button>
        <div class="notification-wrap">
          <button class="icon-button" type="button" id="notification-button" aria-label="Low stock notifications">
            <i data-lucide="bell"></i>
            <span class="notification-dot" id="notification-dot"></span>
          </button>
          <div class="notification-menu" id="notification-menu">
            <h3>Low-stock alerts</h3>
            <div id="notification-list"><div class="skeleton"></div></div>
          </div>
        </div>
        <a class="admin-mini" href="/settings.html" aria-label="Admin profile">
          <span class="avatar">${escapeHtml(initials(currentUser?.name || 'Admin'))}</span>
          <span>
            <strong>${escapeHtml(currentUser?.name || 'Admin')}</strong>
            <span>${escapeHtml(currentUser?.email || '')}</span>
          </span>
        </a>
      </div>
    `;
  };

  const bindLayoutEvents = () => {
    document.querySelectorAll('[data-logout]').forEach((button) => {
      button.addEventListener('click', () => {
        clearToken();
        window.location.href = '/index.html';
      });
    });

    document.querySelectorAll('[data-menu-toggle]').forEach((button) => {
      button.addEventListener('click', () => document.body.classList.add('sidebar-open'));
    });

    document.querySelectorAll('[data-overlay]').forEach((overlay) => {
      overlay.addEventListener('click', () => document.body.classList.remove('sidebar-open'));
    });

    const searchForm = document.getElementById('global-search-form');
    searchForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      const query = document.getElementById('global-search').value.trim();
      window.location.href = `/products.html${query ? `?search=${encodeURIComponent(query)}` : ''}`;
    });

    const notificationButton = document.getElementById('notification-button');
    const notificationMenu = document.getElementById('notification-menu');
    notificationButton?.addEventListener('click', () => {
      notificationMenu?.classList.toggle('open');
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.notification-wrap')) {
        notificationMenu?.classList.remove('open');
      }
    });

    document.getElementById('theme-toggle')?.addEventListener('click', async () => {
      const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      setTheme(theme);
      try {
        await apiFetch('/settings', {
          method: 'PUT',
          body: { preferences: { theme } }
        });
      } catch (error) {
        window.StockFlowUI.toast(error.message, 'warning');
      }
    });
  };

  const loadNotifications = async () => {
    const list = document.getElementById('notification-list');
    const dot = document.getElementById('notification-dot');
    if (!list) return;

    try {
      const response = await apiFetch('/dashboard/low-stock');
      const products = response.data || [];
      dot?.classList.toggle('active', products.length > 0);

      if (!products.length) {
        list.innerHTML = '<p class="muted">No active inventory alerts.</p>';
        return;
      }

      list.innerHTML = products.map((product) => `
        <a class="notification-item" href="/product-details.html?id=${product._id}">
          <img class="thumb" src="${escapeHtml(productImage(product))}" alt="${escapeHtml(product.name)}">
          <span>
            <strong>${escapeHtml(product.name)}</strong>
            <span class="cell-subtitle">${product.quantity} remaining · ${statusBadge(productStatus(product))}</span>
          </span>
        </a>
      `).join('');
      refreshIcons();
    } catch (error) {
      list.innerHTML = `<p class="muted">${escapeHtml(error.message)}</p>`;
    }
  };

  const init = async () => {
    try {
      const response = await apiFetch('/auth/me');
      currentUser = response.user;
      if (currentUser?.preferences?.theme) {
        setTheme(currentUser.preferences.theme);
      }
      renderSidebar();
      renderHeader();
      document.body.insertAdjacentHTML('beforeend', '<div class="app-overlay" data-overlay></div><div class="toast-container"></div>');
      bindLayoutEvents();
      refreshIcons();
      loadNotifications();
    } catch (error) {
      clearToken();
      window.location.href = '/index.html';
    }
  };

  init();
})();
