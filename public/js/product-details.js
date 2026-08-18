(function setupProductDetails() {
  const {
    apiFetch,
    escapeHtml,
    formatDate,
    formatMoney,
    formatNumber,
    getParam,
    productImage,
    productStatus,
    refreshIcons
  } = window.StockFlow;
  const { emptyState, movementBadge, statusBadge, tableLoading } = window.StockFlowUI;

  const productId = getParam('id');
  const title = document.getElementById('details-title');
  const subtitle = document.getElementById('details-subtitle');
  const actions = document.getElementById('details-actions');
  const content = document.getElementById('product-details-content');
  let product = null;

  const renderHistoryRows = (history) => {
    if (!history.length) {
      return '<tr><td colspan="7" class="muted">No stock history for this product yet.</td></tr>';
    }

    return history.map((item) => `
      <tr>
        <td>${formatDate(item.createdAt)}</td>
        <td>${movementBadge(item.action)}</td>
        <td>${formatNumber(item.quantity)}</td>
        <td>${formatNumber(item.previousStock)}</td>
        <td>${formatNumber(item.newStock)}</td>
        <td>${escapeHtml(item.reason)}</td>
        <td>${escapeHtml(item.userId?.name || 'User')}</td>
      </tr>
    `).join('');
  };

  const renderDetails = (history) => {
    const status = productStatus(product);
    title.textContent = product.name;
    subtitle.textContent = `${product.sku} · ${product.category?.name || 'No category'}`;
    actions.innerHTML = `
      <button class="btn btn-success" type="button" id="details-stock-in"><i data-lucide="plus"></i>Add Stock</button>
      <button class="btn btn-danger" type="button" id="details-stock-out"><i data-lucide="minus"></i>Remove Stock</button>
      <a class="btn btn-primary" href="/edit-product.html?id=${product._id}"><i data-lucide="pencil"></i>Edit Product</a>
    `;

    content.innerHTML = `
      <section class="product-detail-layout">
        <div class="detail-card">
          <img class="product-hero-image" src="${escapeHtml(productImage(product))}" alt="${escapeHtml(product.name)}">
          <div class="meta-grid">
            <div class="meta-tile">
              <span>Status</span>
              <strong>${statusBadge(status)}</strong>
            </div>
            <div class="meta-tile">
              <span>Current Stock</span>
              <strong>${formatNumber(product.quantity)}</strong>
            </div>
          </div>
        </div>

        <div class="detail-card">
          <div class="card-header">
            <div>
              <h2>${escapeHtml(product.name)}</h2>
              <p>${escapeHtml(product.description || 'No description provided.')}</p>
            </div>
          </div>
          <div class="grid-3" style="margin-top: 18px;">
            <div class="meta-tile">
              <span>SKU</span>
              <strong>${escapeHtml(product.sku)}</strong>
            </div>
            <div class="meta-tile">
              <span>Category</span>
              <strong>${escapeHtml(product.category?.name || 'Unassigned')}</strong>
            </div>
            <div class="meta-tile">
              <span>Supplier</span>
              <strong>${escapeHtml(product.supplier?.name || 'Unassigned')}</strong>
            </div>
          </div>

          <div class="grid-2" style="margin-top: 18px;">
            <div>
              <h3>Pricing</h3>
              <div class="detail-list">
                <div class="detail-row"><span>Purchase Price</span><strong>${formatMoney(product.purchasePrice)}</strong></div>
                <div class="detail-row"><span>Selling Price</span><strong>${formatMoney(product.sellingPrice)}</strong></div>
                <div class="detail-row"><span>Profit</span><strong>${formatMoney(product.profit)}</strong></div>
                <div class="detail-row"><span>Profit Margin</span><strong>${formatNumber(product.profitMargin)}%</strong></div>
              </div>
            </div>
            <div>
              <h3>Inventory</h3>
              <div class="detail-list">
                <div class="detail-row"><span>Current Stock</span><strong>${formatNumber(product.quantity)}</strong></div>
                <div class="detail-row"><span>Minimum Stock</span><strong>${formatNumber(product.minStock)}</strong></div>
                <div class="detail-row"><span>Maximum Stock</span><strong>${formatNumber(product.maxStock)}</strong></div>
                <div class="detail-row"><span>Last Updated</span><strong>${formatDate(product.updatedAt)}</strong></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="table-card" style="margin-top: 18px;">
        <div class="card-header">
          <div>
            <h2>Stock History</h2>
            <p>Product-specific inventory movements</p>
          </div>
          <a class="btn btn-ghost" href="/history.html?product=${product._id}"><i data-lucide="history"></i>View All</a>
        </div>
        <div class="table-wrap" style="margin-top: 12px;">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Action</th>
                <th>Quantity</th>
                <th>Previous Stock</th>
                <th>New Stock</th>
                <th>Reason</th>
                <th>User</th>
              </tr>
            </thead>
            <tbody>${renderHistoryRows(history)}</tbody>
          </table>
        </div>
      </section>
    `;
    refreshIcons();
  };

  const loadDetails = async () => {
    if (!productId) {
      content.innerHTML = emptyState({ title: 'Product not found', message: 'Missing product ID in the page URL.' });
      refreshIcons();
      return;
    }

    content.innerHTML = '<div class="skeleton" style="height: 420px;"></div>';
    actions.innerHTML = '';

    try {
      const [productResponse, historyResponse] = await Promise.all([
        apiFetch(`/products/${productId}`),
        apiFetch(`/stock-history?product=${productId}&limit=8`)
      ]);
      product = productResponse.product;
      renderDetails(historyResponse.data || []);
    } catch (error) {
      content.innerHTML = emptyState({ title: 'Unable to load product', message: error.message, actionText: 'Back to Products', actionHref: '/products.html' });
      refreshIcons();
    }
  };

  actions.addEventListener('click', (event) => {
    const stockIn = event.target.closest('#details-stock-in');
    const stockOut = event.target.closest('#details-stock-out');

    if (stockIn || stockOut) {
      window.StockFlowStock.openStockModal({
        productId,
        mode: stockIn ? 'stock-in' : 'stock-out',
        onComplete: loadDetails
      });
    }
  });

  loadDetails();
})();
