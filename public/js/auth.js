(function setupAuthPage() {
  const { apiFetch, getToken, setToken, refreshIcons } = window.StockFlow;
  const { setButtonLoading, toast } = window.StockFlowUI;

  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('login-error');
  const toggleButton = document.getElementById('password-toggle');
  const passwordInput = document.getElementById('password');

  const validate = () => {
    const email = document.getElementById('email').value.trim();
    const password = passwordInput.value;

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return 'Enter a valid email address.';
    }
    if (!password) {
      return 'Enter your password.';
    }
    return '';
  };

  if (getToken()) {
    apiFetch('/auth/me', { skipAuthRedirect: true })
      .then(() => { window.location.href = '/dashboard.html'; })
      .catch(() => window.StockFlow.clearToken());
  }

  toggleButton?.addEventListener('click', () => {
    const visible = passwordInput.type === 'text';
    passwordInput.type = visible ? 'password' : 'text';
    toggleButton.innerHTML = `<i data-lucide="${visible ? 'eye' : 'eye-off'}"></i>`;
    refreshIcons();
  });

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.textContent = '';

    const validationMessage = validate();
    if (validationMessage) {
      errorBox.textContent = validationMessage;
      return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    setButtonLoading(submitButton, true, 'Signing in...');

    try {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        skipAuthRedirect: true,
        body: {
          email: document.getElementById('email').value.trim(),
          password: passwordInput.value
        }
      });

      setToken(response.token);
      toast('Welcome back to StockFlow.', 'success');
      window.location.href = '/dashboard.html';
    } catch (error) {
      errorBox.textContent = error.message;
    } finally {
      setButtonLoading(submitButton, false);
    }
  });

  refreshIcons();
})();
