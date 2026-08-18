(function setupSuppliersPage() {
  const { apiFetch, debounce, escapeHtml, formatNumber, qs, refreshIcons } = window.StockFlow;
  const { confirmDialog, emptyState, openModal, setButtonLoading, toast } = window.StockFlowUI;

  const grid = document.getElementById('suppliers-grid');
  const search = document.getElementById('supplier-search');
  let suppliers = [];

  const renderSuppliers = () => {
    if (!suppliers.length) {
      grid.innerHTML = emptyState({
        title: 'No suppliers found',
        message: 'Add supplier contacts before creating products.',
        actionText: 'Add Supplier',
        actionHref: '#'
      });
      grid.querySelector('a')?.addEventListener('click', (event) => {
        event.preventDefault();
        openSupplierModal();
      });
      refreshIcons();
      return;
    }

    grid.innerHTML = suppliers.map((supplier) => `
      <article class="supplier-card">
        <div class="media-cell">
          <span class="avatar">${escapeHtml(window.StockFlow.initials(supplier.name))}</span>
          <span>
            <h3>${escapeHtml(supplier.name)}</h3>
            <span class="cell-subtitle">${escapeHtml(supplier.company || 'Independent supplier')}</span>
          </span>
        </div>
        <div class="detail-list" style="margin-top: 14px;">
          <div class="detail-row"><span>Email</span><strong>${escapeHtml(supplier.email || 'Not set')}</strong></div>
          <div class="detail-row"><span>Phone</span><strong>${escapeHtml(supplier.phone || 'Not set')}</strong></div>
          <div class="detail-row"><span>Products</span><strong>${formatNumber(supplier.productCount)}</strong></div>
          <div class="detail-row"><span>Total Stock</span><strong>${formatNumber(supplier.totalStock)}</strong></div>
        </div>
        <div class="form-actions">
          <button class="btn btn-ghost" type="button" data-edit="${supplier._id}"><i data-lucide="pencil"></i>Edit</button>
          <button class="btn btn-danger" type="button" data-delete="${supplier._id}"><i data-lucide="trash-2"></i>Delete</button>
        </div>
      </article>
    `).join('');
    refreshIcons();
  };

  const loadSuppliers = async () => {
    grid.innerHTML = '<div class="skeleton" style="height: 260px;"></div><div class="skeleton" style="height: 260px;"></div><div class="skeleton" style="height: 260px;"></div>';
    try {
      const response = await apiFetch(`/suppliers${qs({ search: search.value.trim() })}`);
      suppliers = response.data || [];
      renderSuppliers();
    } catch (error) {
      grid.innerHTML = emptyState({ title: 'Unable to load suppliers', message: error.message });
      refreshIcons();
    }
  };

  const openSupplierModal = (supplier = null) => {
    const modal = openModal(`
      <div class="modal-header">
        <div>
          <h2>${supplier ? 'Edit Supplier' : 'Add Supplier'}</h2>
          <p>${supplier ? 'Update supplier contact information.' : 'Create a supplier record for product sourcing.'}</p>
        </div>
        <button class="icon-button" type="button" data-modal-close aria-label="Close"><i data-lucide="x"></i></button>
      </div>
      <form id="supplier-form" novalidate>
        <div id="supplier-error" class="form-error"></div>
        <div class="form-grid">
          <div class="form-group">
            <label for="supplier-name">Supplier Name</label>
            <input id="supplier-name" name="name" type="text" value="${escapeHtml(supplier?.name || '')}" required>
          </div>
          <div class="form-group">
            <label for="supplier-company">Company</label>
            <input id="supplier-company" name="company" type="text" value="${escapeHtml(supplier?.company || '')}">
          </div>
          <div class="form-group">
            <label for="supplier-email">Email</label>
            <input id="supplier-email" name="email" type="email" value="${escapeHtml(supplier?.email || '')}">
          </div>
          <div class="form-group">
            <label for="supplier-phone">Phone</label>
            <input id="supplier-phone" name="phone" type="tel" value="${escapeHtml(supplier?.phone || '')}">
          </div>
          <div class="form-group">
            <label for="supplier-website">Website</label>
            <input id="supplier-website" name="website" type="url" value="${escapeHtml(supplier?.website || '')}">
          </div>
          <div class="form-group">
            <label for="supplier-address">Address</label>
            <input id="supplier-address" name="address" type="text" value="${escapeHtml(supplier?.address || '')}">
          </div>
          <div class="form-group full">
            <label for="supplier-notes">Notes</label>
            <textarea id="supplier-notes" name="notes">${escapeHtml(supplier?.notes || '')}</textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
          <button class="btn btn-primary" type="submit"><i data-lucide="save"></i>${supplier ? 'Save Changes' : 'Add Supplier'}</button>
        </div>
      </form>
    `);

    const form = modal.backdrop.querySelector('#supplier-form');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const errorBox = form.querySelector('#supplier-error');
      const submitButton = form.querySelector('button[type="submit"]');
      const payload = {
        name: form.name.value.trim(),
        company: form.company.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        address: form.address.value.trim(),
        website: form.website.value.trim(),
        notes: form.notes.value.trim()
      };

      if (!payload.name) {
        errorBox.textContent = 'Supplier name is required.';
        return;
      }

      setButtonLoading(submitButton, true);
      try {
        const response = await apiFetch(supplier ? `/suppliers/${supplier._id}` : '/suppliers', {
          method: supplier ? 'PUT' : 'POST',
          body: payload
        });
        toast(response.message || 'Supplier saved successfully.', 'success');
        modal.close();
        loadSuppliers();
      } catch (error) {
        errorBox.textContent = error.message;
      } finally {
        setButtonLoading(submitButton, false);
      }
    });
  };

  const deleteSupplier = async (supplier) => {
    const confirmed = await confirmDialog({
      title: 'Delete Supplier?',
      message: `Delete "${supplier.name}"? This action cannot be undone.`,
      confirmText: 'Delete',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      const response = await apiFetch(`/suppliers/${supplier._id}`, { method: 'DELETE' });
      toast(response.message || 'Supplier deleted successfully.', 'success');
      loadSuppliers();
    } catch (error) {
      if (error.details?.requiresHandling) {
        const deleteProducts = await confirmDialog({
          title: 'Products Are Assigned',
          message: `This supplier has ${error.details.productCount} assigned product${error.details.productCount === 1 ? '' : 's'}. Delete those products with the supplier?`,
          confirmText: 'Delete Products',
          type: 'danger'
        });

        if (!deleteProducts) return;
        try {
          const response = await apiFetch(`/suppliers/${supplier._id}?confirm=true&strategy=delete-products`, { method: 'DELETE' });
          toast(response.message || 'Supplier deleted successfully.', 'success');
          loadSuppliers();
        } catch (secondError) {
          toast(secondError.message, 'error', 'Unable to delete supplier');
        }
        return;
      }

      toast(error.message, 'error', 'Unable to delete supplier');
    }
  };

  document.getElementById('add-supplier').addEventListener('click', () => openSupplierModal());
  search.addEventListener('input', debounce(loadSuppliers, 280));
  grid.addEventListener('click', (event) => {
    const editButton = event.target.closest('[data-edit]');
    const deleteButton = event.target.closest('[data-delete]');

    if (editButton) {
      openSupplierModal(suppliers.find((supplier) => supplier._id === editButton.dataset.edit));
    }

    if (deleteButton) {
      deleteSupplier(suppliers.find((supplier) => supplier._id === deleteButton.dataset.delete));
    }
  });

  loadSuppliers();
})();
