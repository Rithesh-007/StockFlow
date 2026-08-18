(function setupProductsPage() {
  const {
    apiFetch,
    debounce,
    escapeHtml,
    formatMoney,
    formatNumber,
    getParam,
    productImage,
    productStatus,
    qs,
    refreshIcons
  } = window.StockFlow;
  const {
    confirmDialog,
    emptyState,
    renderPagination,
    statusBadge,
    tableLoading,
    toast
  } = window.StockFlowUI;

  const state = {
    page: 1,
    limit: 10,
    lastProducts: []
  };

  const table = document.getElementById('products-table');
  const empty = document.getElementById('products-empty');
  const pagination = document.getElementById('products-pagination');
  const tableWrap = table.closest('.table-wrap');
  const inputs = {
    search: document.getElementById('product-search'),
    category: document.getElementById('category-filter'),
    status: document.getElementById('status-filter'),
    supplier: document.getElementById('supplier-filter'),
    minPrice: document.getElementById('min-price'),
    maxPrice: document.getElementById('max-price'),
    sort: document.getElementById('sort-filter')
  };

  const params = () => ({
    page: state.page,
    limit: state.limit,
    search: inputs.search.value.trim(),
    category: inputs.category.value,
    status: inputs.status.value,
    supplier: inputs.supplier.value,
    minPrice: inputs.minPrice.value,
    maxPrice: inputs.maxPrice.value,
    sort: inputs.sort.value
  });

  const loadLookups = async () => {
    const [categories, suppliers] = await Promise.all([
      apiFetch('/categories'),
      apiFetch('/suppliers')
    ]);

    inputs.category.insertAdjacentHTML('beforeend', (categories.data || []).map((category) => `
      <option value="${category._id}">${escapeHtml(category.name)}</option>
    `).join(''));

    inputs.supplier.insertAdjacentHTML('beforeend', (suppliers.data || []).map((supplier) => `
      <option value="${supplier._id}">${escapeHtml(supplier.name)}</option>
    `).join(''));
  };

  const renderRows = (products) => {
    state.lastProducts = products;
    if (!products.length) {
      table.innerHTML = '';
      tableWrap.style.display = 'none';
      empty.innerHTML = emptyState({
        title: 'No products found',
        message: 'Your inventory is currently empty or does not match these filters.',
        actionText: 'Add Your First Product',
        actionHref: '/add-product.html'
      });
      refreshIcons();
      return;
    }

    tableWrap.style.display = '';
    empty.innerHTML = '';
    table.innerHTML = products.map((product) => `
      <tr>
        <td>
          <div class="product-cell">
            <img class="thumb" src="${escapeHtml(productImage(product))}" alt="${escapeHtml(product.name)}">
            <span>
              <strong class="cell-title">${escapeHtml(product.name)}</strong>
              <span class="cell-subtitle">${escapeHtml(product.description || 'No description')}</span>
            </span>
          </div>
        </td>
        <td>${escapeHtml(product.category?.name || 'Unassigned')}</td>
        <td>${escapeHtml(product.sku)}</td>
        <td>${formatMoney(product.sellingPrice)}</td>
        <td>${formatNumber(product.quantity)} <span class="cell-subtitle">Min ${formatNumber(product.minStock)}</span></td>
        <td>${escapeHtml(product.supplier?.name || 'Unassigned')}</td>
        <td>${statusBadge(productStatus(product))}</td>
        <td>
          <div class="action-group">
            <a class="action-btn" href="/product-details.html?id=${product._id}" aria-label="View ${escapeHtml(product.name)}"><i data-lucide="eye"></i></a>
            <a class="action-btn" href="/edit-product.html?id=${product._id}" aria-label="Edit ${escapeHtml(product.name)}"><i data-lucide="pencil"></i></a>
            <button class="action-btn" type="button" data-stock="${product._id}" aria-label="Manage stock for ${escapeHtml(product.name)}"><i data-lucide="arrow-left-right"></i></button>
            <button class="action-btn" type="button" data-delete="${product._id}" data-name="${escapeHtml(product.name)}" aria-label="Delete ${escapeHtml(product.name)}"><i data-lucide="trash-2"></i></button>
          </div>
        </td>
      </tr>
    `).join('');
    refreshIcons();
  };

  const loadProducts = async () => {
    tableWrap.style.display = '';
    empty.innerHTML = '';
    table.innerHTML = tableLoading(8, 5);

    try {
      const response = await apiFetch(`/products${qs(params())}`);
      renderRows(response.data || []);
      renderPagination(pagination, response.pagination, (page) => {
        state.page = page;
        loadProducts();
      });
    } catch (error) {
      table.innerHTML = '';
      tableWrap.style.display = 'none';
      empty.innerHTML = emptyState({ title: 'Unable to load products', message: error.message });
      refreshIcons();
    }
  };

  const deleteProduct = async (id, name) => {
    const confirmed = await confirmDialog({
      title: 'Delete Product?',
      message: `Are you sure you want to delete "${name}"? This action cannot be undone.`,
      confirmText: 'Delete',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      const response = await apiFetch(`/products/${id}`, { method: 'DELETE' });
      toast(response.message || 'Product deleted successfully.', 'success');
      loadProducts();
    } catch (error) {
      toast(error.message, 'error', 'Unable to delete product');
    }
  };

  const exportProducts = async () => {
    try {
      const response = await apiFetch(`/products${qs({ ...params(), page: 1, limit: 100 })}`);
      const products = response.data || [];
      const rows = [
        ['Product', 'Category', 'SKU', 'Selling Price', 'Stock', 'Supplier', 'Status'],
        ...products.map((product) => [
          product.name,
          product.category?.name || '',
          product.sku,
          product.sellingPrice,
          product.quantity,
          product.supplier?.name || '',
          productStatus(product)
        ])
      ];
      const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `stockflow-products-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast('Products exported successfully.', 'success');
    } catch (error) {
      toast(error.message, 'error', 'Export failed');
    }
  };

  const bindEvents = () => {
    const reloadFirstPage = () => {
      state.page = 1;
      loadProducts();
    };

    inputs.search.addEventListener('input', debounce(reloadFirstPage, 280));
    [inputs.category, inputs.status, inputs.supplier, inputs.sort].forEach((input) => input.addEventListener('change', reloadFirstPage));
    [inputs.minPrice, inputs.maxPrice].forEach((input) => input.addEventListener('input', debounce(reloadFirstPage, 360)));

    table.addEventListener('click', (event) => {
      const deleteButton = event.target.closest('[data-delete]');
      const stockButton = event.target.closest('[data-stock]');

      if (deleteButton) {
        deleteProduct(deleteButton.dataset.delete, deleteButton.dataset.name);
      }

      if (stockButton) {
        window.StockFlowStock.openStockModal({
          productId: stockButton.dataset.stock,
          mode: 'stock-in',
          onComplete: loadProducts
        });
      }
    });

    document.getElementById('export-products').addEventListener('click', exportProducts);
  };

  const init = async () => {
    inputs.search.value = getParam('search') || '';
    await loadLookups();
    bindEvents();
    loadProducts();
  };

  init();
})();
