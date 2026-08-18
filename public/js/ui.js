(function createUiHelpers() {
  const { escapeHtml, refreshIcons } = window.StockFlow;

  const ensureToastContainer = () => {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    return container;
  };

  const toast = (message, type = 'success', title = '') => {
    const container = ensureToastContainer();
    const toastElement = document.createElement('div');
    const icon = type === 'success' ? 'check-circle-2' : type === 'warning' ? 'alert-triangle' : 'x-circle';
    toastElement.className = `toast ${type}`;
    toastElement.innerHTML = `
      <i data-lucide="${icon}"></i>
      <div>
        <strong>${escapeHtml(title || (type === 'success' ? 'Success' : type === 'warning' ? 'Heads up' : 'Error'))}</strong>
        <p>${escapeHtml(message)}</p>
      </div>
      <button class="icon-button" type="button" aria-label="Dismiss"><i data-lucide="x"></i></button>
    `;
    container.appendChild(toastElement);
    refreshIcons();

    const remove = () => {
      toastElement.style.opacity = '0';
      toastElement.style.transform = 'translateY(8px)';
      setTimeout(() => toastElement.remove(), 180);
    };

    toastElement.querySelector('button').addEventListener('click', remove);
    setTimeout(remove, 4800);
  };

  const openModal = (content) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop open';
    backdrop.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${content}</div>`;
    document.body.appendChild(backdrop);
    document.body.classList.add('no-scroll');
    refreshIcons();

    const close = () => {
      backdrop.remove();
      document.body.classList.remove('no-scroll');
    };

    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });

    backdrop.querySelectorAll('[data-modal-close]').forEach((button) => {
      button.addEventListener('click', close);
    });

    return { backdrop, close };
  };

  const confirmDialog = ({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', type = 'danger' }) => new Promise((resolve) => {
    const modal = openModal(`
      <div class="modal-header">
        <div>
          <h2>${escapeHtml(title)}</h2>
          <p>${escapeHtml(message)}</p>
        </div>
        <button class="icon-button" type="button" data-modal-close aria-label="Close"><i data-lucide="x"></i></button>
      </div>
      <div class="form-actions">
        <button class="btn btn-ghost" type="button" data-cancel>${escapeHtml(cancelText)}</button>
        <button class="btn ${type === 'danger' ? 'btn-danger' : 'btn-primary'}" type="button" data-confirm>${escapeHtml(confirmText)}</button>
      </div>
    `);

    modal.backdrop.querySelector('[data-cancel]').addEventListener('click', () => {
      modal.close();
      resolve(false);
    });

    modal.backdrop.querySelector('[data-confirm]').addEventListener('click', () => {
      modal.close();
      resolve(true);
    });
  });

  const statusBadge = (status) => {
    const normalized = String(status).toUpperCase();
    const className = normalized === 'OUT OF STOCK'
      ? 'badge-danger'
      : normalized === 'LOW STOCK'
        ? 'badge-warning'
        : 'badge-success';
    return `<span class="badge ${className}">${escapeHtml(normalized)}</span>`;
  };

  const movementBadge = (action) => {
    const isIn = action === 'stock-in';
    return `<span class="badge ${isIn ? 'badge-success' : 'badge-danger'}">${isIn ? 'STOCK IN' : 'STOCK OUT'}</span>`;
  };

  const emptyState = ({ title, message, actionText = '', actionHref = '', image = window.StockFlow.fallbackImage }) => `
    <div class="empty-state">
      <div>
        <img src="${escapeHtml(image)}" alt="">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        ${actionText ? `<a class="btn btn-primary" href="${escapeHtml(actionHref)}"><i data-lucide="plus"></i>${escapeHtml(actionText)}</a>` : ''}
      </div>
    </div>
  `;

  const renderPagination = (container, pagination, onPageChange) => {
    if (!container || !pagination) return;
    const { page, pages } = pagination;
    if (pages <= 1) {
      container.innerHTML = '';
      return;
    }

    const buttons = [];
    buttons.push(`<button class="page-btn" ${page <= 1 ? 'disabled' : ''} data-page="${page - 1}">Previous</button>`);

    const start = Math.max(1, page - 2);
    const end = Math.min(pages, page + 2);
    for (let current = start; current <= end; current += 1) {
      buttons.push(`<button class="page-btn ${current === page ? 'active' : ''}" data-page="${current}">${current}</button>`);
    }

    buttons.push(`<button class="page-btn" ${page >= pages ? 'disabled' : ''} data-page="${page + 1}">Next</button>`);
    container.innerHTML = buttons.join('');
    container.querySelectorAll('button:not([disabled])').forEach((button) => {
      button.addEventListener('click', () => onPageChange(Number(button.dataset.page)));
    });
  };

  const setButtonLoading = (button, loading, text = 'Saving...') => {
    if (!button) return;
    if (loading) {
      button.dataset.originalText = button.innerHTML;
      button.disabled = true;
      button.innerHTML = `<i data-lucide="loader-2"></i>${escapeHtml(text)}`;
      refreshIcons();
    } else {
      button.disabled = false;
      button.innerHTML = button.dataset.originalText || button.innerHTML;
      refreshIcons();
    }
  };

  const tableLoading = (columns = 8, rows = 5) => Array.from({ length: rows }, () => `
    <tr>${Array.from({ length: columns }, () => '<td><div class="skeleton"></div></td>').join('')}</tr>
  `).join('');

  window.StockFlowUI = {
    confirmDialog,
    emptyState,
    movementBadge,
    openModal,
    renderPagination,
    setButtonLoading,
    statusBadge,
    tableLoading,
    toast
  };
})();
