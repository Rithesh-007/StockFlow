(function setupSettingsPage() {
  const { apiFetch, setTheme } = window.StockFlow;
  const { setButtonLoading, toast } = window.StockFlowUI;

  const form = document.getElementById('settings-form');
  const nameInput = document.getElementById('settings-name');
  const emailInput = document.getElementById('settings-email');
  const themeInput = document.getElementById('settings-theme');
  const minStockInput = document.getElementById('settings-min-stock');
  const lowInput = document.getElementById('notify-low');
  const outInput = document.getElementById('notify-out');

  const fillSettings = (settings) => {
    nameInput.value = settings.profile?.name || '';
    emailInput.value = settings.profile?.email || '';
    themeInput.checked = settings.preferences?.theme === 'dark';
    minStockInput.value = settings.preferences?.defaultMinStock ?? 10;
    lowInput.checked = settings.preferences?.notifications?.lowStock !== false;
    outInput.checked = settings.preferences?.notifications?.outOfStock !== false;
  };

  const loadSettings = async () => {
    const response = await apiFetch('/settings');
    fillSettings(response);
  };

  themeInput.addEventListener('change', () => {
    setTheme(themeInput.checked ? 'dark' : 'light');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const defaultMinStock = Number(minStockInput.value);

    if (!name) {
      toast('Name is required.', 'error');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      toast('Enter a valid email address.', 'error');
      return;
    }
    if (!Number.isInteger(defaultMinStock) || defaultMinStock < 0) {
      toast('Default minimum stock must be a whole number greater than or equal to zero.', 'error');
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    setButtonLoading(submitButton, true, 'Saving...');

    try {
      const response = await apiFetch('/settings', {
        method: 'PUT',
        body: {
          profile: { name, email },
          preferences: {
            theme: themeInput.checked ? 'dark' : 'light',
            defaultMinStock,
            notifications: {
              lowStock: lowInput.checked,
              outOfStock: outInput.checked
            }
          }
        }
      });

      fillSettings(response);
      setTheme(response.preferences.theme);
      toast(response.message || 'Settings saved successfully.', 'success');
    } catch (error) {
      toast(error.message, 'error', 'Unable to save settings');
    } finally {
      setButtonLoading(submitButton, false);
    }
  });

  loadSettings().catch((error) => toast(error.message, 'error', 'Unable to load settings'));
})();
