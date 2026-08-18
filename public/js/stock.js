(function setupStockPage() {
  const {
    apiFetch,
    escapeHtml,
    formatDate,
    formatNumber,
    getParam,
    productStatus,
    qs,
    refreshIcons
  } = window.StockFlow;
  const { movementBadge, setButtonLoading, statusBadge, tableLoading, toast } = window.StockFlowUI;

  const state = {
    action: 'stock-in',
    products: [],
    selectedProduct: null
  };

  const reasonSets = {
    'stock-in': ['New Purchase', 'Supplier Delivery', 'Customer Return', 'Stock Correction', 'Other'],
    'stock-out': ['Sale', 'Damaged', 'Lost', 'Expired', 'Stock Correction', 'Other']
  };

  const form = document.getElementById('stock-form');
  const productSelect = document.getElementById('stock-product');
  const quantityInput = document.getElementById('stock-quantity');
  const reasonSelect = document.getElementById('stock-reason');
  const notesInput = document.getElementById('stock-notes');
  const equation = document.getElementById('stock-equation');
  const errorBox = document.getElementById('stock-error');
  const historyPreview = document.getElementById('stock-history-preview');

  const renderReasons = () => {
    reasonSelect.innerHTML = reasonSets[state.action].map((reason) => `<option value="${escapeHtml(reason)}">${escapeHtml(reason)}</option>`).join('');
  };

  const updateSelectedProduct = () => {
    state.selectedProduct = state.products.find((product) => product._id === productSelect.value) || null;
    renderEquation();
  };

  const renderEquation = () => {
    const previous = Number(state.selectedProduct?.quantity || 0);
    const quantity = Number(quantityInput.value || 0);
    const isIn = state.action === 'stock-in';
    const next = isIn ? previous + quantity : previous - quantity;

    equation.innerHTML = `
      <span>${formatNumber(previous)}</span>
      <strong>${isIn ? '+' : '-'}</strong>
      <span>${formatNumber(quantity)}</span>
      <strong>=</strong>
      <span>${formatNumber(Math.max(next, 0))}</span>
    `;

    errorBox.textContent = !isIn && quantity > previous ? 'Stock cannot become negative.' : '';
  };

  const loadProducts = async () => {
    const response = await apiFetch(`/products${qs({ limit: 100, sort: 'name-az' })}`);
    state.products = response.data || [];
    productSelect.innerHTML = `
      <option value="">Select product</option>
      ${state.products.map((product) => `
        <option value="${product._id}">${escapeHtml(product.name)} · ${escapeHtml(product.sku)} · ${formatNumber(product.quantity)} in stock</option>
      `).join('')}
    `;

    const selected = getParam('product');
    if (selected) productSelect.value = selected;
    updateSelectedProduct();
  };

  const loadHistoryPreview = async () => {
    historyPreview.innerHTML = tableLoading(4, 4);
    try {
      const response = await apiFetch('/stock-history?limit=8');
      const history = response.data || [];
      if (!history.length) {
        historyPreview.innerHTML = '<tr><td colspan="4" class="muted">No stock movements yet.</td></tr>';
        return;
      }

      historyPreview.innerHTML = history.map((item) => `
        <tr>
          <td>${formatDate(item.createdAt)}</td>
          <td>${escapeHtml(item.productName)}</td>
          <td>${movementBadge(item.action)}</td>
          <td>${formatNumber(item.quantity)}</td>
        </tr>
      `).join('');
      refreshIcons();
    } catch (error) {
      historyPreview.innerHTML = `<tr><td colspan="4" class="muted">${escapeHtml(error.message)}</td></tr>`;
    }
  };

  const setAction = (action) => {
    state.action = action;
    document.querySelectorAll('.segmented button').forEach((button) => {
      button.classList.toggle('active', button.dataset.action === action);
    });
    renderReasons();
    renderEquation();
  };

  document.querySelectorAll('.segmented button').forEach((button) => {
    button.addEventListener('click', () => setAction(button.dataset.action));
  });

  productSelect.addEventListener('change', updateSelectedProduct);
  quantityInput.addEventListener('input', renderEquation);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.textContent = '';

    const quantity = Number(quantityInput.value);
    if (!state.selectedProduct) {
      errorBox.textContent = 'Select a product.';
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      errorBox.textContent = 'Quantity must be a whole number greater than zero.';
      return;
    }
    if (state.action === 'stock-out' && quantity > Number(state.selectedProduct.quantity)) {
      errorBox.textContent = 'Stock cannot become negative.';
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    setButtonLoading(submitButton, true, 'Updating...');

    try {
      const response = await apiFetch(`/products/${state.selectedProduct._id}/${state.action}`, {
        method: 'POST',
        body: {
          quantity,
          reason: reasonSelect.value,
          notes: notesInput.value.trim()
        }
      });

      toast(response.message || 'Stock updated successfully.', 'success');
      quantityInput.value = '';
      notesInput.value = '';
      await loadProducts();
      await loadHistoryPreview();
    } catch (error) {
      errorBox.textContent = error.message;
    } finally {
      setButtonLoading(submitButton, false);
    }
  });

  const init = async () => {
    renderReasons();
    renderEquation();
    await loadProducts();
    await loadHistoryPreview();
    refreshIcons();
  };

  init();
})();
