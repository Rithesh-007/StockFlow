(function setupProductForm() {
  const {
    apiFetch,
    escapeHtml,
    fallbackImage,
    getParam,
    productImage,
    refreshIcons
  } = window.StockFlow;
  const { setButtonLoading, toast } = window.StockFlowUI;

  const form = document.getElementById('product-form');
  const mode = document.body.dataset.mode || 'add';
  const productId = getParam('id');
  let currentProduct = null;
  let settings = null;

  const renderForm = ({ categories = [], suppliers = [] }) => {
    const categoryOptions = categories.map((category) => `<option value="${category._id}">${escapeHtml(category.name)}</option>`).join('');
    const supplierOptions = suppliers.map((supplier) => `<option value="${supplier._id}">${escapeHtml(supplier.name)}</option>`).join('');

    form.innerHTML = `
      <div id="product-form-error" class="form-error" role="alert"></div>
      <div class="form-grid">
        <h3 class="form-section-title">Basic Information</h3>
        <div class="form-group">
          <label for="product-name">Product Name</label>
          <input id="product-name" name="name" type="text" required>
          <div class="field-error" data-error-for="name"></div>
        </div>
        <div class="form-group">
          <label for="product-sku">SKU</label>
          <input id="product-sku" name="sku" type="text" required>
          <div class="field-error" data-error-for="sku"></div>
        </div>
        <div class="form-group full">
          <label for="product-description">Description</label>
          <textarea id="product-description" name="description"></textarea>
        </div>
        <div class="form-group">
          <label for="product-category">Category</label>
          <select id="product-category" name="category" required>
            <option value="">Select category</option>
            ${categoryOptions}
          </select>
          <div class="field-error" data-error-for="category"></div>
        </div>
        <div class="form-group">
          <label for="product-supplier">Supplier</label>
          <select id="product-supplier" name="supplier" required>
            <option value="">Select supplier</option>
            ${supplierOptions}
          </select>
          <div class="field-error" data-error-for="supplier"></div>
        </div>

        <h3 class="form-section-title">Pricing</h3>
        <div class="form-group">
          <label for="purchase-price">Purchase Price</label>
          <input id="purchase-price" name="purchasePrice" type="number" min="0" step="0.01" required>
          <div class="field-error" data-error-for="purchasePrice"></div>
        </div>
        <div class="form-group">
          <label for="selling-price">Selling Price</label>
          <input id="selling-price" name="sellingPrice" type="number" min="0" step="0.01" required>
          <div class="field-error" data-error-for="sellingPrice"></div>
        </div>

        <h3 class="form-section-title">Inventory</h3>
        ${mode === 'add' ? `
          <div class="form-group">
            <label for="quantity">Current Quantity</label>
            <input id="quantity" name="quantity" type="number" min="0" step="1" value="0" required>
            <div class="field-error" data-error-for="quantity"></div>
          </div>
        ` : `
          <div class="form-group">
            <label>Current Quantity</label>
            <div class="meta-tile">
              <span>Managed through Stock Management</span>
              <strong id="current-quantity-display">0</strong>
            </div>
          </div>
        `}
        <div class="form-group">
          <label for="min-stock">Minimum Stock Level</label>
          <input id="min-stock" name="minStock" type="number" min="0" step="1" required>
          <div class="field-error" data-error-for="minStock"></div>
        </div>
        <div class="form-group">
          <label for="max-stock">Maximum Stock Level</label>
          <input id="max-stock" name="maxStock" type="number" min="0" step="1">
          <div class="field-error" data-error-for="maxStock"></div>
        </div>

        <h3 class="form-section-title">Product Image</h3>
        <div class="form-group">
          <label for="product-image">Image URL</label>
          <input id="product-image" name="image" type="url" placeholder="https://images.unsplash.com/...">
        </div>
        <div class="form-group">
          <label>Preview</label>
          <img id="image-preview" class="image-preview" src="${fallbackImage}" alt="">
        </div>
      </div>
      <div class="form-actions">
        <a class="btn btn-ghost" href="/products.html">Cancel</a>
        <button class="btn btn-primary" type="submit"><i data-lucide="save"></i>${mode === 'add' ? 'Add Product' : 'Save Changes'}</button>
      </div>
    `;
    refreshIcons();
  };

  const setFieldError = (field, message = '') => {
    const target = form.querySelector(`[data-error-for="${field}"]`);
    if (target) target.textContent = message;
  };

  const clearErrors = () => {
    form.querySelector('#product-form-error').textContent = '';
    form.querySelectorAll('.field-error').forEach((element) => {
      element.textContent = '';
    });
  };

  const numberValue = (formData, field) => Number(formData.get(field));

  const validate = (payload) => {
    clearErrors();
    let valid = true;
    const required = [
      ['name', 'Product name is required.'],
      ['sku', 'SKU is required.'],
      ['category', 'Category is required.'],
      ['supplier', 'Supplier is required.']
    ];

    required.forEach(([field, message]) => {
      if (!payload[field]) {
        setFieldError(field, message);
        valid = false;
      }
    });

    ['purchasePrice', 'sellingPrice'].forEach((field) => {
      if (!Number.isFinite(Number(payload[field])) || Number(payload[field]) < 0) {
        setFieldError(field, `${field === 'purchasePrice' ? 'Purchase' : 'Selling'} price cannot be negative.`);
        valid = false;
      }
    });

    ['quantity', 'minStock', 'maxStock'].forEach((field) => {
      if (payload[field] !== undefined && payload[field] !== '' && (!Number.isInteger(Number(payload[field])) || Number(payload[field]) < 0)) {
        setFieldError(field, `${field === 'quantity' ? 'Quantity' : field === 'minStock' ? 'Minimum stock' : 'Maximum stock'} cannot be negative.`);
        valid = false;
      }
    });

    if (payload.maxStock !== '' && Number(payload.maxStock) < Number(payload.minStock)) {
      setFieldError('maxStock', 'Maximum stock must be greater than or equal to minimum stock.');
      valid = false;
    }

    return valid;
  };

  const readPayload = () => {
    const formData = new FormData(form);
    const payload = {
      name: formData.get('name').trim(),
      sku: formData.get('sku').trim(),
      description: formData.get('description').trim(),
      category: formData.get('category'),
      supplier: formData.get('supplier'),
      purchasePrice: numberValue(formData, 'purchasePrice'),
      sellingPrice: numberValue(formData, 'sellingPrice'),
      minStock: numberValue(formData, 'minStock'),
      maxStock: formData.get('maxStock') === '' ? '' : numberValue(formData, 'maxStock'),
      image: formData.get('image').trim()
    };

    if (mode === 'add') {
      payload.quantity = numberValue(formData, 'quantity');
    }

    return payload;
  };

  const fillForm = (product) => {
    form.querySelector('#product-name').value = product.name || '';
    form.querySelector('#product-sku').value = product.sku || '';
    form.querySelector('#product-description').value = product.description || '';
    form.querySelector('#product-category').value = product.category?._id || product.category || '';
    form.querySelector('#product-supplier').value = product.supplier?._id || product.supplier || '';
    form.querySelector('#purchase-price').value = product.purchasePrice ?? '';
    form.querySelector('#selling-price').value = product.sellingPrice ?? '';
    form.querySelector('#min-stock').value = product.minStock ?? settings?.preferences?.defaultMinStock ?? 10;
    form.querySelector('#max-stock').value = product.maxStock ?? 100;
    form.querySelector('#product-image').value = product.image || '';
    form.querySelector('#image-preview').src = productImage(product);

    const quantityDisplay = form.querySelector('#current-quantity-display');
    if (quantityDisplay) quantityDisplay.textContent = product.quantity ?? 0;
    if (mode === 'add') form.querySelector('#quantity').value = product.quantity ?? 0;
  };

  const bindEvents = () => {
    const imageInput = form.querySelector('#product-image');
    const preview = form.querySelector('#image-preview');
    imageInput.addEventListener('input', () => {
      preview.src = imageInput.value.trim() || fallbackImage;
    });
    preview.addEventListener('error', () => {
      preview.src = fallbackImage;
    }, { once: false });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const payload = readPayload();
      if (!validate(payload)) return;

      const submitButton = form.querySelector('button[type="submit"]');
      setButtonLoading(submitButton, true, mode === 'add' ? 'Adding...' : 'Saving...');

      try {
        const response = await apiFetch(mode === 'add' ? '/products' : `/products/${productId}`, {
          method: mode === 'add' ? 'POST' : 'PUT',
          body: payload
        });
        toast(response.message || 'Product saved successfully.', 'success');
        window.location.href = `/product-details.html?id=${response.product._id}`;
      } catch (error) {
        const errorBox = form.querySelector('#product-form-error');
        errorBox.textContent = Array.isArray(error.details) ? error.details.join(' ') : error.message;
      } finally {
        setButtonLoading(submitButton, false);
      }
    });
  };

  const init = async () => {
    if (mode === 'edit' && !productId) {
      form.innerHTML = '<div class="form-error">Missing product ID.</div>';
      return;
    }

    form.innerHTML = '<div class="skeleton" style="height: 420px;"></div>';

    try {
      const [categoriesResponse, suppliersResponse, settingsResponse] = await Promise.all([
        apiFetch('/categories'),
        apiFetch('/suppliers'),
        apiFetch('/settings').catch(() => null)
      ]);
      settings = settingsResponse;

      renderForm({
        categories: categoriesResponse.data || [],
        suppliers: suppliersResponse.data || []
      });

      if (mode === 'edit') {
        const productResponse = await apiFetch(`/products/${productId}`);
        currentProduct = productResponse.product;
        fillForm(currentProduct);
      } else {
        fillForm({
          minStock: settings?.preferences?.defaultMinStock ?? 10,
          maxStock: 100,
          quantity: 0,
          image: ''
        });
      }

      bindEvents();
    } catch (error) {
      form.innerHTML = `<div class="form-error">${escapeHtml(error.message)}</div>`;
    }
  };

  init();
})();
