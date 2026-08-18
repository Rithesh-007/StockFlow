(function setupCategoriesPage() {
  const { apiFetch, debounce, escapeHtml, fallbackImage, formatNumber, qs, refreshIcons } = window.StockFlow;
  const { confirmDialog, emptyState, openModal, setButtonLoading, toast } = window.StockFlowUI;

  const grid = document.getElementById('categories-grid');
  const search = document.getElementById('category-search');
  let categories = [];

  const renderCategories = () => {
    if (!categories.length) {
      grid.innerHTML = emptyState({
        title: 'No categories found',
        message: 'Create categories to organize products and stock reporting.',
        actionText: 'Add Category',
        actionHref: '#'
      });
      grid.querySelector('a')?.addEventListener('click', (event) => {
        event.preventDefault();
        openCategoryModal();
      });
      refreshIcons();
      return;
    }

    grid.innerHTML = categories.map((category) => `
      <article class="category-card">
        <img src="${escapeHtml(category.image || fallbackImage)}" alt="${escapeHtml(category.name)}">
        <div class="category-card-body">
          <div class="card-header">
            <div>
              <h3>${escapeHtml(category.name)}</h3>
              <p>${escapeHtml(category.description || 'No description')}</p>
            </div>
          </div>
          <div class="meta-grid">
            <div class="meta-tile">
              <span>Products</span>
              <strong>${formatNumber(category.productCount)}</strong>
            </div>
            <div class="meta-tile">
              <span>Total Stock</span>
              <strong>${formatNumber(category.totalStock)}</strong>
            </div>
          </div>
          <div class="form-actions">
            <button class="btn btn-ghost" type="button" data-edit="${category._id}"><i data-lucide="pencil"></i>Edit</button>
            <button class="btn btn-danger" type="button" data-delete="${category._id}"><i data-lucide="trash-2"></i>Delete</button>
          </div>
        </div>
      </article>
    `).join('');
    refreshIcons();
  };

  const loadCategories = async () => {
    grid.innerHTML = '<div class="skeleton" style="height: 260px;"></div><div class="skeleton" style="height: 260px;"></div><div class="skeleton" style="height: 260px;"></div>';
    try {
      const response = await apiFetch(`/categories${qs({ search: search.value.trim() })}`);
      categories = response.data || [];
      renderCategories();
    } catch (error) {
      grid.innerHTML = emptyState({ title: 'Unable to load categories', message: error.message });
      refreshIcons();
    }
  };

  const openCategoryModal = (category = null) => {
    const modal = openModal(`
      <div class="modal-header">
        <div>
          <h2>${category ? 'Edit Category' : 'Add Category'}</h2>
          <p>${category ? 'Update this category.' : 'Create a category for product grouping.'}</p>
        </div>
        <button class="icon-button" type="button" data-modal-close aria-label="Close"><i data-lucide="x"></i></button>
      </div>
      <form id="category-form" novalidate>
        <div id="category-error" class="form-error"></div>
        <div class="form-grid">
          <div class="form-group">
            <label for="category-name">Category Name</label>
            <input id="category-name" name="name" type="text" value="${escapeHtml(category?.name || '')}" required>
          </div>
          <div class="form-group">
            <label for="category-image">Image URL</label>
            <input id="category-image" name="image" type="url" value="${escapeHtml(category?.image || '')}">
          </div>
          <div class="form-group full">
            <label for="category-description">Description</label>
            <textarea id="category-description" name="description">${escapeHtml(category?.description || '')}</textarea>
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-ghost" type="button" data-modal-close>Cancel</button>
          <button class="btn btn-primary" type="submit"><i data-lucide="save"></i>${category ? 'Save Changes' : 'Add Category'}</button>
        </div>
      </form>
    `);

    const form = modal.backdrop.querySelector('#category-form');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const errorBox = form.querySelector('#category-error');
      const submitButton = form.querySelector('button[type="submit"]');
      const payload = {
        name: form.name.value.trim(),
        image: form.image.value.trim(),
        description: form.description.value.trim()
      };

      if (!payload.name) {
        errorBox.textContent = 'Category name is required.';
        return;
      }

      setButtonLoading(submitButton, true);
      try {
        const response = await apiFetch(category ? `/categories/${category._id}` : '/categories', {
          method: category ? 'PUT' : 'POST',
          body: payload
        });
        toast(response.message || 'Category saved successfully.', 'success');
        modal.close();
        loadCategories();
      } catch (error) {
        errorBox.textContent = error.message;
      } finally {
        setButtonLoading(submitButton, false);
      }
    });
  };

  const deleteCategory = async (category) => {
    const confirmed = await confirmDialog({
      title: 'Delete Category?',
      message: `Delete "${category.name}"? This action cannot be undone.`,
      confirmText: 'Delete',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      const response = await apiFetch(`/categories/${category._id}`, { method: 'DELETE' });
      toast(response.message || 'Category deleted successfully.', 'success');
      loadCategories();
    } catch (error) {
      if (error.details?.requiresHandling) {
        const deleteProducts = await confirmDialog({
          title: 'Products Are Assigned',
          message: `This category has ${error.details.productCount} assigned product${error.details.productCount === 1 ? '' : 's'}. Delete those products with the category?`,
          confirmText: 'Delete Products',
          type: 'danger'
        });

        if (!deleteProducts) return;
        try {
          const response = await apiFetch(`/categories/${category._id}?confirm=true&strategy=delete-products`, { method: 'DELETE' });
          toast(response.message || 'Category deleted successfully.', 'success');
          loadCategories();
        } catch (secondError) {
          toast(secondError.message, 'error', 'Unable to delete category');
        }
        return;
      }

      toast(error.message, 'error', 'Unable to delete category');
    }
  };

  document.getElementById('add-category').addEventListener('click', () => openCategoryModal());
  search.addEventListener('input', debounce(loadCategories, 280));
  grid.addEventListener('click', (event) => {
    const editButton = event.target.closest('[data-edit]');
    const deleteButton = event.target.closest('[data-delete]');

    if (editButton) {
      openCategoryModal(categories.find((category) => category._id === editButton.dataset.edit));
    }

    if (deleteButton) {
      deleteCategory(categories.find((category) => category._id === deleteButton.dataset.delete));
    }
  });

  loadCategories();
})();
