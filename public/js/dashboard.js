(function setupDashboard() {
  const {
    apiFetch,
    escapeHtml,
    formatMoney,
    formatNumber,
    productImage,
    productStatus,
    refreshIcons,
    timeAgo
  } = window.StockFlow;
  const { emptyState, movementBadge, statusBadge } = window.StockFlowUI;

  const statsGrid = document.getElementById('stats-grid');
  const recentActivity = document.getElementById('recent-activity');
  const lowStockList = document.getElementById('low-stock-list');

  const statDefinitions = [
    ['totalProducts', 'Total Products', 'package', 'Products tracked'],
    ['totalStock', 'Total Stock', 'boxes', 'Units available'],
    ['lowStock', 'Low Stock', 'alert-triangle', 'Needs reorder'],
    ['outOfStock', 'Out of Stock', 'circle-slash', 'Unavailable items'],
    ['inventoryValue', 'Inventory Value', 'dollar-sign', 'Purchase value']
  ];

  const renderStatsLoading = () => {
    statsGrid.innerHTML = statDefinitions.map(() => `
      <article class="stat-card">
        <div class="skeleton" style="width: 44%;"></div>
        <div class="skeleton" style="width: 70%; height: 30px; margin-top: 24px;"></div>
        <div class="skeleton" style="width: 52%; margin-top: 12px;"></div>
      </article>
    `).join('');
  };

  const renderStats = (stats) => {
    statsGrid.innerHTML = statDefinitions.map(([key, label, icon, note]) => {
      const value = key === 'inventoryValue' ? formatMoney(stats[key]) : formatNumber(stats[key]);
      return `
        <article class="stat-card">
          <div class="stat-top">
            <span>${label}</span>
            <span class="stat-icon"><i data-lucide="${icon}"></i></span>
          </div>
          <div class="stat-value">${value}</div>
          <div class="stat-note">${note}</div>
        </article>
      `;
    }).join('');
    refreshIcons();
  };

  const chartColors = {
    blue: '#2563eb',
    green: '#16a34a',
    orange: '#f59e0b',
    red: '#dc2626',
    cyan: '#0ea5e9',
    violet: '#7c3aed',
    slate: '#64748b'
  };

  const renderCharts = (charts) => {
    const chartDefaults = {
      responsive: true,
      plugins: {
        legend: {
          labels: {
            boxWidth: 12,
            usePointStyle: true
          }
        }
      },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, grid: { color: 'rgba(148, 163, 184, 0.18)' } }
      }
    };

    new Chart(document.getElementById('inventory-chart'), {
      type: 'bar',
      data: {
        labels: charts.inventoryOverview.labels,
        datasets: [{
          label: 'Stock',
          data: charts.inventoryOverview.values,
          borderRadius: 6,
          backgroundColor: chartColors.blue
        }]
      },
      options: chartDefaults
    });

    new Chart(document.getElementById('movement-chart'), {
      type: 'line',
      data: {
        labels: charts.stockMovement.labels.map((label) => label.slice(5)),
        datasets: [
          {
            label: 'Stock Added',
            data: charts.stockMovement.stockIn,
            tension: 0.35,
            borderColor: chartColors.green,
            backgroundColor: 'rgba(22, 163, 74, 0.12)',
            fill: true
          },
          {
            label: 'Stock Removed',
            data: charts.stockMovement.stockOut,
            tension: 0.35,
            borderColor: chartColors.red,
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            fill: true
          }
        ]
      },
      options: chartDefaults
    });

    new Chart(document.getElementById('category-chart'), {
      type: 'doughnut',
      data: {
        labels: charts.categoryDistribution.labels,
        datasets: [{
          data: charts.categoryDistribution.values,
          backgroundColor: [
            chartColors.blue,
            chartColors.green,
            chartColors.orange,
            chartColors.cyan,
            chartColors.violet,
            chartColors.red,
            chartColors.slate
          ],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'bottom',
            labels: { boxWidth: 12, usePointStyle: true }
          }
        }
      }
    });
  };

  const renderRecentActivity = (items) => {
    if (!items.length) {
      recentActivity.innerHTML = '<p class="muted">No stock activity yet.</p>';
      return;
    }

    recentActivity.innerHTML = items.map((item) => `
      <div class="timeline-item">
        <span class="timeline-icon ${item.action === 'stock-out' ? 'out' : ''}">
          <i data-lucide="${item.action === 'stock-in' ? 'plus' : 'minus'}"></i>
        </span>
        <div>
          <strong>${item.action === 'stock-in' ? '+' : '-'}${formatNumber(item.quantity)} ${escapeHtml(item.productName)}</strong>
          <span>${movementBadge(item.action)} · ${escapeHtml(item.reason)} · ${timeAgo(item.createdAt)}</span>
        </div>
      </div>
    `).join('');
    refreshIcons();
  };

  const renderLowStock = (products) => {
    if (!products.length) {
      lowStockList.innerHTML = emptyState({
        title: 'No low-stock products',
        message: 'Your current inventory levels are above the minimum thresholds.'
      });
      refreshIcons();
      return;
    }

    lowStockList.innerHTML = products.map((product) => `
      <article class="low-stock-item">
        <img class="thumb" src="${escapeHtml(productImage(product))}" alt="${escapeHtml(product.name)}">
        <div>
          <strong>${escapeHtml(product.name)}</strong>
          <span class="cell-subtitle">${escapeHtml(product.category?.name || 'No category')}</span>
          <span class="cell-subtitle">${formatNumber(product.quantity)} remaining · Minimum: ${formatNumber(product.minStock)}</span>
        </div>
        <div class="action-group">
          ${statusBadge(productStatus(product))}
          <a class="btn btn-ghost" href="/stock.html?product=${product._id}"><i data-lucide="arrow-left-right"></i>Manage Stock</a>
        </div>
      </article>
    `).join('');
    refreshIcons();
  };

  const init = async () => {
    renderStatsLoading();
    recentActivity.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    lowStockList.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div>';

    try {
      const [stats, charts, recent, lowStock] = await Promise.all([
        apiFetch('/dashboard/stats'),
        apiFetch('/dashboard/charts'),
        apiFetch('/dashboard/recent-activity'),
        apiFetch('/dashboard/low-stock')
      ]);

      renderStats(stats);
      renderCharts(charts);
      renderRecentActivity(recent.data || []);
      renderLowStock(lowStock.data || []);
    } catch (error) {
      statsGrid.innerHTML = '';
      recentActivity.innerHTML = '';
      lowStockList.innerHTML = emptyState({
        title: 'Dashboard unavailable',
        message: error.message
      });
      refreshIcons();
    }
  };

  init();
})();
