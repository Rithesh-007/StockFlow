(function setupHistoryPage() {
  const {
    apiFetch,
    debounce,
    escapeHtml,
    formatDate,
    formatNumber,
    getParam,
    qs,
    refreshIcons
  } = window.StockFlow;
  const { emptyState, movementBadge, renderPagination, tableLoading } = window.StockFlowUI;

  const state = {
    page: 1,
    limit: 12
  };

  const table = document.getElementById('history-table');
  const tableWrap = table.closest('.table-wrap');
  const empty = document.getElementById('history-empty');
  const pagination = document.getElementById('history-pagination');
  const filters = {
    search: document.getElementById('history-search'),
    date: document.getElementById('history-date'),
    product: document.getElementById('history-product'),
    action: document.getElementById('history-action'),
    user: document.getElementById('history-user')
  };

  const params = () => ({
    page: state.page,
    limit: state.limit,
    search: filters.search.value.trim(),
    date: filters.date.value,
    product: filters.product.value,
    action: filters.action.value,
    user: filters.user.value.trim()
  });

  const loadProducts = async () => {
    const response = await apiFetch(`/products${qs({ limit: 100, sort: 'name-az' })}`);
    filters.product.insertAdjacentHTML('beforeend', (response.data || []).map((product) => `
      <option value="${product._id}">${escapeHtml(product.name)} · ${escapeHtml(product.sku)}</option>
    `).join(''));

    const selectedProduct = getParam('product');
    if (selectedProduct) filters.product.value = selectedProduct;
  };

  const renderHistory = (history) => {
    if (!history.length) {
      tableWrap.style.display = 'none';
      empty.innerHTML = emptyState({
        title: 'No stock history found',
        message: 'No movements match the selected filters.'
      });
      refreshIcons();
      return;
    }

    tableWrap.style.display = '';
    empty.innerHTML = '';
    table.innerHTML = history.map((item) => `
      <tr>
        <td>${formatDate(item.createdAt)}</td>
        <td>
          <div class="media-cell">
            <span>
              <strong class="cell-title">${escapeHtml(item.productName)}</strong>
              <span class="cell-subtitle">${escapeHtml(item.productSku)}</span>
            </span>
          </div>
        </td>
        <td>${movementBadge(item.action)}</td>
        <td>${formatNumber(item.quantity)}</td>
        <td>${formatNumber(item.previousStock)}</td>
        <td>${formatNumber(item.newStock)}</td>
        <td>${escapeHtml(item.reason)}</td>
        <td>${escapeHtml(item.userId?.name || 'User')}</td>
      </tr>
    `).join('');
    refreshIcons();
  };

  const loadHistory = async () => {
    tableWrap.style.display = '';
    empty.innerHTML = '';
    table.innerHTML = tableLoading(8, 6);

    try {
      const response = await apiFetch(`/stock-history${qs(params())}`);
      renderHistory(response.data || []);
      renderPagination(pagination, response.pagination, (page) => {
        state.page = page;
        loadHistory();
      });
    } catch (error) {
      tableWrap.style.display = 'none';
      empty.innerHTML = emptyState({ title: 'Unable to load history', message: error.message });
      refreshIcons();
    }
  };

  const bindEvents = () => {
    const reloadFirstPage = () => {
      state.page = 1;
      loadHistory();
    };

    filters.search.addEventListener('input', debounce(reloadFirstPage, 280));
    filters.user.addEventListener('input', debounce(reloadFirstPage, 280));
    [filters.date, filters.product, filters.action].forEach((input) => input.addEventListener('change', reloadFirstPage));
  };

  const init = async () => {
    await loadProducts();
    bindEvents();
    loadHistory();
  };

  init();
})();
