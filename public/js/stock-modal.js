(function createStockModal() {
  const { apiFetch, escapeHtml, formatNumber, productImage, refreshIcons } = window.StockFlow;
  const { openModal, setButtonLoading, toast } = window.StockFlowUI;

  const reasonOptions = {
    'stock-in': ['New Purchase', 'Supplier Delivery', 'Customer Return', 'Stock Correction', 'Other'],
    'stock-out': ['Sale', 'Damaged', 'Lost', 'Expired', 'Stock Correction', 'Other']
  };

  const openStockModal = async ({ productId, mode = 'stock-in', onComplete }) => {
    const productResponse = await apiFetch(`/products/${productId}`);
    const product = productResponse.product;
    const isStockIn = mode === 'stock-in';
    const title = isStockIn ? 'Add Stock' : 'Remove Stock';
    const currentQuantity = Number(product.quantity || 0);

    const modal = openModal(`
      <div class="modal-header">
        <div>
          <h2>${title}</h2>
          <p>${escapeHtml(product.name)} · ${formatNumber(currentQuantity)} currently available</p>
        </div>
        <button class="icon-button" type="button" data-modal-close aria-label="Close"><i data-lucide="x"></i></button>
      </div>
      <div class="media-cell" style="margin-bottom: 16px;">
        <img class="thumb thumb-lg" src="${escapeHtml(productImage(product))}" alt="${escapeHtml(product.name)}">
        <span>
          <strong class="cell-title">${escapeHtml(product.name)}</strong>
          <span class="cell-subtitle">${escapeHtml(product.sku)} · ${escapeHtml(product.category?.name || 'No category')}</span>
        </span>
      </div>
      <form id="quick-stock-form" novalidate>
        <div class="form-grid">
          <div class="form-group">
            <label for="quick-stock-quantity">Quantity</label>
            <input id="quick-stock-quantity" type="number" min="1" step="1" required>
          </div>
          <div class="form-group">
            <label for="quick-stock-reason">Reason</label>
            <select id="quick-stock-reason" required>
              ${reasonOptions[mode].map((reason) => `<option value="${escapeHtml(reason)}">${escapeHtml(reason)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group full">
            <label for="quick-stock-notes">Notes</label>
            <textarea id="quick-stock-notes" placeholder="Optional movement notes"></textarea>
          </div>
        </div>
        <div id="quick-stock-equation" class="stock-equation"></div>
        <div id="quick-stock-error" class="form-error"></div>
        <div class="form-actions">
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
          <button class="btn ${isStockIn ? 'btn-success' : 'btn-danger'}" type="submit">
            <i data-lucide="${isStockIn ? 'plus' : 'minus'}"></i>${title}
          </button>
        </div>
      </form>
    `);

    const form = modal.backdrop.querySelector('#quick-stock-form');
    const quantityInput = modal.backdrop.querySelector('#quick-stock-quantity');
    const equation = modal.backdrop.querySelector('#quick-stock-equation');
    const errorBox = modal.backdrop.querySelector('#quick-stock-error');

    const renderEquation = () => {
      const quantity = Number(quantityInput.value || 0);
      const nextQuantity = isStockIn ? currentQuantity + quantity : currentQuantity - quantity;
      equation.innerHTML = `
        <span>${formatNumber(currentQuantity)}</span>
        <strong>${isStockIn ? '+' : '-'}</strong>
        <span>${formatNumber(quantity)}</span>
        <strong>=</strong>
        <span>${formatNumber(Math.max(nextQuantity, 0))}</span>
      `;
      errorBox.textContent = !isStockIn && quantity > currentQuantity
        ? 'Stock cannot become negative.'
        : '';
    };

    quantityInput.addEventListener('input', renderEquation);
    renderEquation();

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      errorBox.textContent = '';
      const quantity = Number(quantityInput.value);

      if (!Number.isInteger(quantity) || quantity < 1) {
        errorBox.textContent = 'Quantity must be a whole number greater than zero.';
        return;
      }

      if (!isStockIn && quantity > currentQuantity) {
        errorBox.textContent = 'Stock cannot become negative.';
        return;
      }

      const submitButton = form.querySelector('button[type="submit"]');
      setButtonLoading(submitButton, true, 'Updating...');

      try {
        const response = await apiFetch(`/products/${productId}/${mode}`, {
          method: 'POST',
          body: {
            quantity,
            reason: modal.backdrop.querySelector('#quick-stock-reason').value,
            notes: modal.backdrop.querySelector('#quick-stock-notes').value.trim()
          }
        });

        toast(response.message || 'Stock updated successfully.', 'success');
        modal.close();
        if (typeof onComplete === 'function') onComplete(response.product, response.history);
      } catch (error) {
        errorBox.textContent = error.message;
      } finally {
        setButtonLoading(submitButton, false);
      }
    });

    refreshIcons();
  };

  window.StockFlowStock = {
    openStockModal
  };
})();
