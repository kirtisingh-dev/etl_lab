/**
 * Supabase Executive Analytics Dashboard Logic
 * Integrates Supabase REST APIs (users, products, orders, destinations)
 * Custom Navigation panel (Statistical Summary, CSV Download, Log Out)
 * Selective Dynamic Graph Dataset Color Dimming on Filter Change.
 */

// Supabase API Credentials
const SUPABASE_CONFIG = {
  baseUrl: 'https://odeuawxctnccypbrdbpq.supabase.co/rest/v1',
  apiKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9kZXVhd3hjdG5jY3lwYnJkYnBxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUzNDIxODgsImV4cCI6MjEwMDkxODE4OH0.Z782IRRwi0Wmezb7UtogX3TYHf-VLguVzlBTy0dxkbQ'
};

// Global App State
const state = {
  raw: {
    users: [],
    products: [],
    orders: [],
    destinations: []
  },
  maps: {
    users: new Map(),
    products: new Map(),
    destinations: new Map()
  },
  enrichedOrders: [],
  filters: {
    dateRange: 'ALL',
    country: 'ALL',
    destination: 'ALL',
    category: 'ALL',
    status: 'ALL',
    tableSearch: ''
  },
  tablePage: 1,
  pageSize: 8,
  charts: {}
};

// Country Code Map
const COUNTRY_MAP = {
  '91': { name: 'India', flag: '🇮🇳' },
  '1': { name: 'USA / Canada', flag: '🇺🇸' },
  '44': { name: 'UK', flag: '🇬🇧' },
  '61': { name: 'Australia', flag: '🇦🇺' },
  '81': { name: 'Japan', flag: '🇯🇵' },
  '65': { name: 'Singapore', flag: '🇸🇬' },
  '852': { name: 'Hong Kong', flag: '🇭🇰' },
  '49': { name: 'Germany', flag: '🇩🇪' },
  '33': { name: 'France', flag: '🇫🇷' },
  '55': { name: 'Brazil', flag: '🇧🇷' }
};

// Toast Notifications Helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = 'toast';
  
  let icon = 'fa-info-circle';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'error') icon = 'fa-circle-exclamation';

  toast.innerHTML = `
    <i class="fa-solid ${icon}" style="color: var(--accent-primary);"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Fetch Supabase Resource Helper
async function fetchSupabaseResource(endpoint) {
  const response = await fetch(`${SUPABASE_CONFIG.baseUrl}/${endpoint}`, {
    method: 'GET',
    headers: {
      'apikey': SUPABASE_CONFIG.apiKey,
      'Authorization': `Bearer ${SUPABASE_CONFIG.apiKey}`,
      'Content-Type': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status} fetching ${endpoint}`);
  }

  return response.json();
}

// DOM Initialization
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  setupNavigationHandlers();
  setupFilterListeners();
  loadDashboardData();
});

function updateCompanyTitle(companyName) {
    const titleElement = document.getElementById('dynamicCompanyTitle');

    if (!titleElement) {
        console.error('dynamicCompanyTitle was not found');
        return;
    }

    titleElement.textContent = companyName
        ? `${companyName} — Executive Analytics Dashboard`
        : 'Executive Analytics Dashboard';
}
updateCompanyTitle('SupaAnalytics');

function setupNavigationHandlers() {

    // Statistical Summary
    document.getElementById('navSummaryBtn')
        ?.addEventListener('click', openSummaryModal);

    document.getElementById('closeSummaryModal')
        ?.addEventListener('click', () => {
            document.getElementById('summaryModal')
                ?.classList.remove('active');
        });


    // Trending News
    document.getElementById('navTrendingBtn')
        ?.addEventListener('click', openTrendingNews);

    document.getElementById('closeNewsModal')
        ?.addEventListener('click', () => {
            document.getElementById('newsModal')
                ?.classList.remove('active');
        });


    // Download CSV
    document.getElementById('navDownloadBtn')
        ?.addEventListener('click', downloadDashboardCsv);


    // Logout
    document.getElementById('navLogoutBtn')
        ?.addEventListener('click', () => {

            document.getElementById('logoutModal')
                ?.classList.add('active');

            document.getElementById('mainContentBody').style.opacity = '0.2';

            showToast('Logged out of session', 'info');
        });


    // Re-login
    document.getElementById('reloginBtn')
        ?.addEventListener('click', () => {

            document.getElementById('logoutModal')
                ?.classList.remove('active');

            document.getElementById('mainContentBody').style.opacity = '1';

            showToast('Welcome back! Session restored.', 'success');
        });


    // Sidebar Toggle
    const sidebar = document.getElementById('sidebar');

    document.getElementById('sidebarToggleBtn')
        ?.addEventListener('click', () => {
            sidebar?.classList.toggle('open');
        });


    // Refresh
    document.getElementById('refreshBtn')
        ?.addEventListener('click', () => {

            const icon = document.querySelector('#refreshBtn i');

            icon?.classList.add('fa-spin');

            loadDashboardData().finally(() => {
                setTimeout(() => {
                    icon?.classList.remove('fa-spin');
                }, 600);
            });

        });


    // Dark / Light Theme
    document.getElementById('themeToggleBtn')
        ?.addEventListener('click', toggleTheme);
}

// Open Statistical Summary Modal
function openSummaryModal() {
  const data = getFilteredData();
  const summaryModal = document.getElementById('summaryModal');
  if (!summaryModal) return;

  const totalRev = data.orders.reduce((sum, o) => sum + o.amount, 0);
  const avgOrder = data.orders.length > 0 ? totalRev / data.orders.length : 0;

  document.getElementById('summaryUsersCount').textContent = data.users.length.toLocaleString();
  document.getElementById('summaryRevenueVal').textContent = `$${totalRev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  document.getElementById('summaryAvgOrderVal').textContent = `$${avgOrder.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  summaryModal.classList.add('active');
}
function openTrendingNews() {
    console.log("Trending Insights clicked");

    const modal = document.getElementById('newsModal');
    const container = document.getElementById('newsContainer');

    if (!modal) {
        console.error("newsModal was not found");
        return;
    }

    if (!container) {
        console.error("newsContainer was not found");
        return;
    }

    // Open modal
    modal.classList.add('active');

    // Get current filtered Supabase data
    const data = getFilteredData();

    const orders = data.orders || [];
    const users = data.users || [];
    const products = data.products || [];

    // No data available
    if (orders.length === 0) {
        container.innerHTML = `
            <div style="
                padding:1rem;
                background:var(--bg-input);
                border:1px solid var(--border-color);
                border-radius:var(--radius-md);
            ">
                <strong>No Trending Insights Available</strong>
                <p style="
                    color:var(--text-muted);
                    margin-top:0.5rem;
                ">
                    There are no Supabase order records matching the
                    current filters.
                </p>
            </div>
        `;
        return;
    }

    const insights = [];

    /* ==========================================
       1. TOP SELLING PRODUCT
    ========================================== */

    const productCounts = {};

    orders.forEach(order => {
        const product = order.productName || 'Unknown Product';

        productCounts[product] =
            (productCounts[product] || 0) + 1;
    });

    const topProduct = Object.entries(productCounts)
        .sort((a, b) => b[1] - a[1])[0];

    if (topProduct) {
        insights.push({
            icon: 'fa-box',
            title: 'Top Selling Product',
            text: `${topProduct[0]} is currently the most ordered product with ${topProduct[1]} order${topProduct[1] === 1 ? '' : 's'}.`
        });
    }


    /* ==========================================
       2. TOP DESTINATION
    ========================================== */

    const destinationCounts = {};

    orders.forEach(order => {
        const destination =
            order.destinationName || 'Global Coverage';

        destinationCounts[destination] =
            (destinationCounts[destination] || 0) + 1;
    });

    const topDestination = Object.entries(destinationCounts)
        .sort((a, b) => b[1] - a[1])[0];

    if (topDestination) {
        insights.push({
            icon: 'fa-location-dot',
            title: 'Trending Destination',
            text: `${topDestination[0]} is the most popular destination with ${topDestination[1]} order${topDestination[1] === 1 ? '' : 's'}.`
        });
    }


    /* ==========================================
       3. TOP PRODUCT CATEGORY
    ========================================== */

    const categoryCounts = {};

    orders.forEach(order => {
        const category =
            order.productCategory || 'Other';

        categoryCounts[category] =
            (categoryCounts[category] || 0) + 1;
    });

    const topCategory = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])[0];

    if (topCategory) {
        insights.push({
            icon: 'fa-layer-group',
            title: 'Popular Category',
            text: `${topCategory[0]} is currently the leading product category with ${topCategory[1]} order${topCategory[1] === 1 ? '' : 's'}.`
        });
    }


    /* ==========================================
       4. ORDER STATUS TREND
    ========================================== */

    const statusCounts = {};

    orders.forEach(order => {
        const status = order.status || 'Unknown';

        statusCounts[status] =
            (statusCounts[status] || 0) + 1;
    });

    const topStatus = Object.entries(statusCounts)
        .sort((a, b) => b[1] - a[1])[0];

    if (topStatus) {
        insights.push({
            icon: 'fa-chart-pie',
            title: 'Dominant Order Status',
            text: `${topStatus[0]} is the most common order status, representing ${topStatus[1]} of ${orders.length} filtered orders.`
        });
    }


    /* ==========================================
       5. REVENUE INSIGHT
    ========================================== */

    const totalRevenue = orders.reduce(
        (sum, order) => sum + Number(order.amount || 0),
        0
    );

    const averageOrder =
        orders.length > 0
            ? totalRevenue / orders.length
            : 0;

    insights.push({
        icon: 'fa-dollar-sign',
        title: 'Revenue Performance',
        text: `The current filtered dataset generated $${totalRevenue.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })} in revenue, with an average order value of $${averageOrder.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}.`
    });


    /* ==========================================
       6. CUSTOMER INSIGHT
    ========================================== */

    const customerCounts = {};

    orders.forEach(order => {
        const customer =
            order.userName || 'Unknown Customer';

        customerCounts[customer] =
            (customerCounts[customer] || 0) + 1;
    });

    const topCustomer = Object.entries(customerCounts)
        .sort((a, b) => b[1] - a[1])[0];

    if (topCustomer) {
        insights.push({
            icon: 'fa-user',
            title: 'Most Active Customer',
            text: `${topCustomer[0]} has the highest order activity with ${topCustomer[1]} order${topCustomer[1] === 1 ? '' : 's'}.`
        });
    }


/* ==========================================
   DISPLAY INSIGHTS
========================================== */

container.innerHTML = `
    <div style="
        display:grid !important;
        grid-template-columns:repeat(2, minmax(0, 1fr)) !important;
        gap:16px !important;
        width:100% !important;
        max-width:none !important;
        box-sizing:border-box !important;
    ">

        ${insights.map(insight => `
            <div style="
                display:block !important;
                width:100% !important;
                min-width:0 !important;
                max-width:none !important;
                box-sizing:border-box !important;
                padding:16px !important;
                background:var(--bg-input);
                border:1px solid var(--border-color);
                border-radius:var(--radius-md);
            ">

                <div style="
                    display:flex !important;
                    align-items:center;
                    gap:10px;
                    margin-bottom:8px;
                ">

                    <i class="fa-solid ${insight.icon}"
                       style="
                           color:var(--accent-primary);
                           font-size:1.1rem;
                           flex-shrink:0;
                       ">
                    </i>

                    <strong>
                        ${insight.title}
                    </strong>

                </div>

                <p style="
                    color:var(--text-muted);
                    margin:0;
                    line-height:1.5;
                ">
                    ${insight.text}
                </p>

            </div>
        `).join('')}

    </div>
`;
}
// Download Dashboard CSV File
function downloadDashboardCsv() {
  const data = getFilteredData();

  if (data.orders.length === 0) {
    showToast('No order records available to download.', 'error');
    return;
  }

  let csvContent = 'Order ID,User Name,Product Name,Destination,Amount ($),Status,Date\n';

  data.orders.forEach(o => {
    const row = [
      `"ORD-${o.order_no}"`,
      `"${o.userName.replace(/"/g, '""')}"`,
      `"${o.productName.replace(/"/g, '""')}"`,
      `"${o.destinationName.replace(/"/g, '""')}"`,
      `"${o.amount.toFixed(2)}"`,
      `"${o.status}"`,
      `"${o.order_date_time || '2026-01-01'}"`
    ].join(',');
    csvContent += row + '\n';
  });

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `supabase_dashboard_export_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast('Dashboard data CSV downloaded successfully!', 'success');
}

// Setup Global Filter Listeners
function setupFilterListeners() {
  ['filterDateRange', 'filterCountry', 'filterDestination', 'filterCategory', 'filterStatus'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', (e) => {
      const key = id.replace('filter', '').toLowerCase();
      if (key === 'daterange') state.filters.dateRange = e.target.value;
      if (key === 'country') state.filters.country = e.target.value;
      if (key === 'country') {updateCountryFlag();}
      if (key === 'destination') state.filters.destination = e.target.value;
      if (key === 'category') state.filters.category = e.target.value;
      if (key === 'status') state.filters.status = e.target.value;

      state.tablePage = 1;
      updateDashboardUI();
    });
  });

  document.getElementById('resetFiltersBtn')?.addEventListener('click', () => {
    state.filters.dateRange = 'ALL';
    state.filters.country = 'ALL';
    state.filters.destination = 'ALL';
    state.filters.category = 'ALL';
    state.filters.status = 'ALL';
    state.filters.tableSearch = '';

    document.getElementById('filterDateRange').value = 'ALL';
    document.getElementById('filterCountry').value = 'ALL';
    document.getElementById('filterDestination').value = 'ALL';
    document.getElementById('filterCategory').value = 'ALL';
    document.getElementById('filterStatus').value = 'ALL';
    document.getElementById('tableSearchInput').value = '';

    state.tablePage = 1;
    updateDashboardUI();
    showToast('All filters reset to default.', 'info');
  });

  document.getElementById('tableSearchInput')?.addEventListener('input', (e) => {
    state.filters.tableSearch = e.target.value.toLowerCase().trim();
    state.tablePage = 1;
    renderRelationalOrdersTable();
  });

  document.getElementById('prevTableBtn')?.addEventListener('click', () => {
    if (state.tablePage > 1) {
      state.tablePage--;
      renderRelationalOrdersTable();
    }
  });

  document.getElementById('nextTableBtn')?.addEventListener('click', () => {
    const filtered = getFilteredData().orders;
    const totalPages = Math.ceil(filtered.length / state.pageSize);
    if (state.tablePage < totalPages) {
      state.tablePage++;
      renderRelationalOrdersTable();
    }
  });
}

// Load & Join Supabase Data
async function loadDashboardData() {
  const statusDot = document.getElementById('apiStatusDot');
  const statusText = document.getElementById('apiStatusText');
  const lastUpdatedTime = document.getElementById('lastUpdatedTime');

  if (statusDot) statusDot.className = 'status-dot loading';
  if (statusText) statusText.textContent = 'Syncing Supabase...';

  try {
    const [users, products, orders, destinations] = await Promise.all([
      fetchSupabaseResource('users'),
      fetchSupabaseResource('products'),
      fetchSupabaseResource('orders'),
      fetchSupabaseResource('destinations')
    ]);

    state.raw.users = users || [];
    state.raw.products = products || [];
    state.raw.orders = orders || [];
    state.raw.destinations = destinations || [];

    state.maps.users.clear();
    state.raw.users.forEach(u => state.maps.users.set(u.user_id, u));

    state.maps.products.clear();
    state.raw.products.forEach(p => {
      const name = (p.productName || '').toLowerCase();
      let category = 'Add-Ons & Other';
      if (name.includes('esim')) category = 'eSIM';
      else if (name.includes('plastic') || name.includes('sim')) category = 'Plastic SIM';

      p.category = category;
      state.maps.products.set(p.prod_id, p);
    });

    state.maps.destinations.clear();
    state.raw.destinations.forEach(d => state.maps.destinations.set(d.destination_id, d));

    const possibleStatuses = ['Delivered', 'Processing', 'Delivered', 'Pending', 'Delivered', 'Cancelled'];
    state.enrichedOrders = state.raw.orders.map((order, idx) => {
      const user = state.maps.users.get(order.user_id) || {};
      const product = state.maps.products.get(order.product_id) || {};
      
      let destName = 'Global Coverage';
      if (product.coverageDestinations) {
        const primaryCode = product.coverageDestinations.split(',')[0].trim();
        const matchedDest = state.maps.destinations.get(primaryCode);
        if (matchedDest) destName = matchedDest.destination_name;
        else destName = primaryCode;
      }

      const status = order.status || possibleStatuses[idx % possibleStatuses.length];

      return {
        ...order,
        userName: user.name ? user.name.trim() : `User #${order.user_id}`,
        countryCode: user.country_code ? String(user.country_code) : 'Other',
        productName: product.productName || `Product #${order.product_id}`,
        productCategory: product.category || 'eSIM',
        destinationName: destName,
        status: status,
        amount: parseFloat(order.amount || 0)
      };
    });

    populateFilterDropdowns();

    if (statusDot) statusDot.className = 'status-dot';
    if (statusText) statusText.textContent = 'Supabase Connected';
    if (lastUpdatedTime) {
      const now = new Date();
      lastUpdatedTime.textContent = `Updated ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    function updateCountryFlag() {

  const countrySelect = document.getElementById('filterCountry');
  const flagDisplay = document.getElementById('countryFlagDisplay');

  if (!countrySelect || !flagDisplay) return;

  const code = countrySelect.value;

  // All countries
  if (code === 'ALL') {
    flagDisplay.className = 'country-flag-display';
    flagDisplay.textContent = '🌎';
    return;
  }

  const info = COUNTRY_MAP[code];

  if (!info || !info.iso) {
    flagDisplay.className = 'country-flag-display';
    flagDisplay.textContent = '🌐';
    return;
  }

  flagDisplay.textContent = '';
  flagDisplay.className =
    `country-flag-display fi fi-${info.iso.toLowerCase()}`;
}
    updateDashboardUI();
    showToast('Live Supabase data synchronized!', 'success');
  } catch (err) {
    console.error('Error loading dashboard data:', err);
    if (statusDot) statusDot.className = 'status-dot loading';
    if (statusText) statusText.textContent = 'API Error';
    showToast(`Error syncing Supabase: ${err.message}`, 'error');
  }
}

// Populate Filter Options
function populateFilterDropdowns() {
  const countrySelect = document.getElementById('filterCountry');
  if (countrySelect) {
    const codes = [...new Set(state.raw.users.map(u => String(u.country_code)).filter(Boolean))].sort();
    countrySelect.innerHTML = '<option value="ALL">All Countries</option>';
    codes.forEach(code => {
  const info = COUNTRY_MAP[code] || {
    name: `Country +${code}`,
    iso: null
  };

  const opt = document.createElement('option');

  opt.value = code;

  // Keep the select working exactly as before.
  opt.textContent = `+${code} (${info.name})`;

  countrySelect.appendChild(opt);
});
  }

  const destSelect = document.getElementById('filterDestination');
  if (destSelect) {
    const dests = [...new Set(state.enrichedOrders.map(o => o.destinationName).filter(Boolean))].sort();
    destSelect.innerHTML = '<option value="ALL">All Destinations</option>';
    dests.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d;
      opt.textContent = d;
      destSelect.appendChild(opt);
    });
  }
}

// Global Filter Pipeline
function getFilteredData() {
  let filteredOrders = [...state.enrichedOrders];
  let filteredUsers = [...state.raw.users];
  let filteredProducts = [...state.raw.products];

  if (state.filters.dateRange !== 'ALL') {
    if (state.filters.dateRange === '2026') {
      filteredOrders = filteredOrders.filter(o => o.order_date_time && o.order_date_time.startsWith('2026'));
    } else if (state.filters.dateRange === '2025') {
      filteredOrders = filteredOrders.filter(o => o.order_date_time && o.order_date_time.startsWith('2025'));
    }
  }

  if (state.filters.country !== 'ALL') {
    filteredUsers = filteredUsers.filter(u => String(u.country_code) === state.filters.country);
    filteredOrders = filteredOrders.filter(o => o.countryCode === state.filters.country);
  }

  if (state.filters.destination !== 'ALL') {
    filteredOrders = filteredOrders.filter(o => o.destinationName === state.filters.destination);
  }

  if (state.filters.category !== 'ALL') {
    filteredProducts = filteredProducts.filter(p => p.category === state.filters.category);
    filteredOrders = filteredOrders.filter(o => o.productCategory === state.filters.category);
  }

  if (state.filters.status !== 'ALL') {
    filteredOrders = filteredOrders.filter(o => o.status === state.filters.status);
  }

  return {
    users: filteredUsers,
    products: filteredProducts,
    orders: filteredOrders,
    destinations: state.raw.destinations
  };
}

/**
 * Filter Relevancy Evaluator for Graph Dataset Colors:
 * Determines if a chart entity is relevant to current active filters.
 */
function isEntityRelevant(entity) {
  const f = state.filters;
  const isAnyFilterActive = f.country !== 'ALL' || f.category !== 'ALL' || f.destination !== 'ALL' || f.status !== 'ALL' || f.dateRange !== 'ALL';

  if (!isAnyFilterActive) return true; // All charts full vibrant if no filter active

  if (entity === 'users') {
    return f.country !== 'ALL';
  }
  if (entity === 'products') {
    return f.category !== 'ALL';
  }
  if (entity === 'destinations') {
    return f.destination !== 'ALL';
  }
  if (entity === 'orders') {
    return f.status !== 'ALL' || f.dateRange !== 'ALL' || f.country !== 'ALL' || f.category !== 'ALL' || f.destination !== 'ALL';
  }
  return true;
}

// Re-render UI & Apply Selective Dimming to both Graph Dataset Colors and Card Containers
function updateDashboardUI() {
  const data = getFilteredData();

  updateKpis(data);
  renderChartUsersCountry(data);
  renderChartOrdersTime(data);
  renderChartProductsCategory(data);
  renderChartOrderStatus(data);
  renderChartMonthlyRevenue(data);
  renderChartTopDestinations(data);
  renderChartTopCustomers(data);
  renderChartTopProducts(data);
  renderRelationalOrdersTable();

  updateSelectiveDimming();
}

function updateSelectiveDimming() {
  const f = state.filters;
  const isAnyFilterActive = f.country !== 'ALL' || f.category !== 'ALL' || f.destination !== 'ALL' || f.status !== 'ALL' || f.dateRange !== 'ALL';

  const allCards = document.querySelectorAll('[data-entity]');

  allCards.forEach(card => {
    const cardEntity = card.getAttribute('data-entity');
    const relevant = isEntityRelevant(cardEntity);
    const existingBadge = card.querySelector('.dimmed-overlay-badge');

    if (isAnyFilterActive && !relevant) {
      card.classList.add('chart-dimmed');
      if (!existingBadge) {
        const badge = document.createElement('span');
        badge.className = 'dimmed-overlay-badge';
        badge.innerHTML = `<i class="fa-solid fa-eye-slash"></i> Filter Inactive`;
        card.appendChild(badge);
      }
    } else {
      card.classList.remove('chart-dimmed');
      existingBadge?.remove();
    }
  });
}

// Update Top KPI Cards
function updateKpis(data) {
  document.getElementById('kpiTotalUsers').textContent = data.users.length.toLocaleString();
  document.getElementById('kpiTotalProducts').textContent = data.products.length.toLocaleString();
  document.getElementById('kpiTotalOrders').textContent = data.orders.length.toLocaleString();
  document.getElementById('kpiTotalDestinations').textContent = data.destinations.length.toLocaleString();

  const totalRev = data.orders.reduce((sum, o) => sum + o.amount, 0);
  document.getElementById('kpiTotalRevenue').textContent = totalRev.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Helper: Get Chart Colors
function getChartThemeColors() {
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  return {
    textColor: isDark ? '#94a3b8' : '#475569',
    gridColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)'
  };
}

/* ==========================================================================
   Chart 1: Users by Country (Entity: 'users')
   ========================================================================== */
function renderChartUsersCountry(data) {
  const ctx = document.getElementById('chartUsersCountry')?.getContext('2d');
  if (!ctx) return;

  const counts = {};
  data.users.forEach(u => {
    const code = `+${u.country_code || 'Other'}`;
    counts[code] = (counts[code] || 0) + 1;
  });

  const labels = Object.keys(counts);
  const values = Object.values(counts);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('users');

  if (state.charts.usersCountry) state.charts.usersCountry.destroy();

  state.charts.usersCountry = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Users',
        data: values,
        backgroundColor: isRelevant ? '#3b82f6' : 'rgba(100, 116, 139, 0.25)',
        borderColor: isRelevant ? '#6366f1' : 'rgba(148, 163, 184, 0.4)',
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } },
        y: { ticks: { color: theme.textColor, precision: 0 }, grid: { color: theme.gridColor } }
      }
    }
  });
}

/* ==========================================================================
   Chart 2: Orders Over Time (Entity: 'orders')
   ========================================================================== */
function renderChartOrdersTime(data) {
  const ctx = document.getElementById('chartOrdersTime')?.getContext('2d');
  if (!ctx) return;

  const timeCounts = {};
  data.orders.forEach(o => {
    const date = o.order_date_time || '2026-01-01';
    timeCounts[date] = (timeCounts[date] || 0) + 1;
  });

  const sortedDates = Object.keys(timeCounts).sort();
  const values = sortedDates.map(d => timeCounts[d]);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('orders');

  if (state.charts.ordersTime) state.charts.ordersTime.destroy();

  state.charts.ordersTime = new Chart(ctx, {
    type: 'line',
    data: {
      labels: sortedDates,
      datasets: [{
        label: 'Orders',
        data: values,
        borderColor: isRelevant ? '#60a5fa' : 'rgba(148, 163, 184, 0.4)',
        backgroundColor: isRelevant ? 'rgba(96, 165, 250, 0.15)' : 'rgba(100, 116, 139, 0.08)',
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: isRelevant ? '#3b82f6' : 'rgba(100, 116, 139, 0.4)'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } },
        y: { ticks: { color: theme.textColor, precision: 0 }, grid: { color: theme.gridColor } }
      }
    }
  });
}

/* ==========================================================================
   Chart 3: Products by Category (Entity: 'products')
   ========================================================================== */
function renderChartProductsCategory(data) {
  const ctx = document.getElementById('chartProductsCategory')?.getContext('2d');
  if (!ctx) return;

  const counts = { 'eSIM': 0, 'Plastic SIM': 0, 'Add-Ons & Other': 0 };
  data.products.forEach(p => {
    counts[p.category] = (counts[p.category] || 0) + 1;
  });

  const labels = Object.keys(counts);
  const values = Object.values(counts);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('products');

  if (state.charts.productsCategory) state.charts.productsCategory.destroy();

  const vibrantColors = ['#3b82f6', '#10b981', '#f59e0b'];
  const dimmedColors = ['rgba(100, 116, 139, 0.25)', 'rgba(71, 85, 105, 0.25)', 'rgba(51, 65, 85, 0.25)'];

  state.charts.productsCategory = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Products',
        data: values,
        backgroundColor: isRelevant ? vibrantColors : dimmedColors,
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } },
        y: { ticks: { color: theme.textColor, precision: 0 }, grid: { color: theme.gridColor } }
      }
    }
  });
}

/* ==========================================================================
   Chart 4: Order Status Breakdown (Entity: 'orders')
   ========================================================================== */
function renderChartOrderStatus(data) {
  const ctx = document.getElementById('chartOrderStatus')?.getContext('2d');
  if (!ctx) return;

  const counts = { 'Delivered': 0, 'Processing': 0, 'Pending': 0, 'Cancelled': 0 };
  data.orders.forEach(o => {
    counts[o.status] = (counts[o.status] || 0) + 1;
  });

  const labels = Object.keys(counts);
  const values = Object.values(counts);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('orders');

  if (state.charts.orderStatus) state.charts.orderStatus.destroy();

  const vibrantColors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444'];
  const dimmedColors = ['rgba(100, 116, 139, 0.25)', 'rgba(71, 85, 105, 0.25)', 'rgba(51, 65, 85, 0.25)', 'rgba(30, 41, 59, 0.25)'];

  state.charts.orderStatus = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: isRelevant ? vibrantColors : dimmedColors,
        borderWidth: 0,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: theme.textColor, font: { family: 'Outfit', size: 11 } } }
      },
      cutout: '65%'
    }
  });
}

/* ==========================================================================
   Chart 5: Monthly Revenue (Entity: 'orders')
   ========================================================================== */
function renderChartMonthlyRevenue(data) {
  const ctx = document.getElementById('chartMonthlyRevenue')?.getContext('2d');
  if (!ctx) return;

  const monthRevenue = {};
  data.orders.forEach(o => {
    const month = o.order_date_time ? o.order_date_time.substring(0, 7) : '2026-01';
    monthRevenue[month] = (monthRevenue[month] || 0) + o.amount;
  });

  const labels = Object.keys(monthRevenue).sort();
  const values = labels.map(m => monthRevenue[m]);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('orders');

  if (state.charts.monthlyRevenue) state.charts.monthlyRevenue.destroy();

  state.charts.monthlyRevenue = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Revenue ($)',
        data: values,
        backgroundColor: isRelevant ? '#10b981' : 'rgba(100, 116, 139, 0.25)',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } },
        y: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } }
      }
    }
  });
}

/* ==========================================================================
   Chart 6: Top Destinations (Entity: 'destinations')
   ========================================================================== */
function renderChartTopDestinations(data) {
  const ctx = document.getElementById('chartTopDestinations')?.getContext('2d');
  if (!ctx) return;

  const destCounts = {};
  data.orders.forEach(o => {
    const dest = o.destinationName || 'Global Coverage';
    destCounts[dest] = (destCounts[dest] || 0) + 1;
  });

  const sorted = Object.entries(destCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const labels = sorted.map(s => s[0]);
  const values = sorted.map(s => s[1]);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('destinations');

  if (state.charts.topDestinations) state.charts.topDestinations.destroy();

  state.charts.topDestinations = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Orders',
        data: values,
        backgroundColor: isRelevant ? '#06b6d4' : 'rgba(100, 116, 139, 0.25)',
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } },
        y: { ticks: { color: theme.textColor, precision: 0 }, grid: { color: theme.gridColor } }
      }
    }
  });
}

/* ==========================================================================
   Chart 7: Top Customers (Entity: 'orders')
   ========================================================================== */
function renderChartTopCustomers(data) {
  const ctx = document.getElementById('chartTopCustomers')?.getContext('2d');
  if (!ctx) return;

  const userOrderCount = {};
  data.orders.forEach(o => {
    const name = o.userName;
    userOrderCount[name] = (userOrderCount[name] || 0) + 1;
  });

  const sorted = Object.entries(userOrderCount).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const labels = sorted.map(s => s[0]);
  const values = sorted.map(s => s[1]);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('orders');

  if (state.charts.topCustomers) state.charts.topCustomers.destroy();

  state.charts.topCustomers = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Total Orders',
        data: values,
        backgroundColor: isRelevant ? '#818cf8' : 'rgba(100, 116, 139, 0.25)',
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: theme.textColor, precision: 0 }, grid: { color: theme.gridColor } },
        y: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } }
      }
    }
  });
}

/* ==========================================================================
   Chart 8: Top Selling Products (Entity: 'products')
   ========================================================================== */
function renderChartTopProducts(data) {
  const ctx = document.getElementById('chartTopProducts')?.getContext('2d');
  if (!ctx) return;

  const prodCounts = {};
  data.orders.forEach(o => {
    const prod = o.productName.length > 28 ? o.productName.substring(0, 28) + '...' : o.productName;
    prodCounts[prod] = (prodCounts[prod] || 0) + 1;
  });

  const sorted = Object.entries(prodCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const labels = sorted.map(s => s[0]);
  const values = sorted.map(s => s[1]);
  const theme = getChartThemeColors();
  const isRelevant = isEntityRelevant('products');

  if (state.charts.topProducts) state.charts.topProducts.destroy();

  state.charts.topProducts = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Units Sold',
        data: values,
        backgroundColor: isRelevant ? '#f59e0b' : 'rgba(100, 116, 139, 0.25)',
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: theme.textColor, precision: 0 }, grid: { color: theme.gridColor } },
        y: { ticks: { color: theme.textColor }, grid: { color: theme.gridColor } }
      }
    }
  });
}

/* ==========================================================================
   Relational Orders Data Table
   ========================================================================== */
function renderRelationalOrdersTable() {
  const tbody = document.getElementById('ordersDataTableBody');
  const infoSpan = document.getElementById('tableInfoSpan');
  const pageSpan = document.getElementById('pageIndicatorSpan');
  const prevBtn = document.getElementById('prevTableBtn');
  const nextBtn = document.getElementById('nextTableBtn');

  if (!tbody) return;

  let orders = getFilteredData().orders;

  if (state.filters.tableSearch) {
    const q = state.filters.tableSearch;
    orders = orders.filter(o =>
      String(o.order_no).toLowerCase().includes(q) ||
      o.userName.toLowerCase().includes(q) ||
      o.productName.toLowerCase().includes(q) ||
      o.destinationName.toLowerCase().includes(q)
    );
  }

  const totalItems = orders.length;
  const totalPages = Math.ceil(totalItems / state.pageSize) || 1;

  if (state.tablePage > totalPages) state.tablePage = totalPages;

  const startIdx = (state.tablePage - 1) * state.pageSize;
  const pageOrders = orders.slice(startIdx, startIdx + state.pageSize);

  tbody.innerHTML = '';

  if (pageOrders.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 2rem; color: var(--text-muted);">
          No matching order records found.
        </td>
      </tr>
    `;
  } else {
    pageOrders.forEach(order => {
      let badgeClass = 'badge-delivered';
      if (order.status === 'Processing') badgeClass = 'badge-processing';
      if (order.status === 'Pending') badgeClass = 'badge-pending';
      if (order.status === 'Cancelled') badgeClass = 'badge-cancelled';

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>#ORD-${order.order_no}</strong></td>
        <td><div style="font-weight: 600;">${order.userName}</div></td>
        <td><span style="font-size: 0.85rem; color: var(--text-secondary);">${order.productName}</span></td>
        <td><span class="badge" style="background: var(--bg-input); border: 1px solid var(--border-color);"><i class="fa-solid fa-location-dot" style="color: var(--accent-primary);"></i> ${order.destinationName}</span></td>
        <td><strong style="color: var(--accent-success);">$${order.amount.toFixed(2)}</strong></td>
        <td><span class="badge ${badgeClass}">${order.status}</span></td>
        <td>${order.order_date_time || '2026-01-01'}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  if (infoSpan) {
    const end = Math.min(startIdx + state.pageSize, totalItems);
    infoSpan.textContent = `Showing ${totalItems > 0 ? startIdx + 1 : 0} - ${end} of ${totalItems} orders`;
  }
  if (pageSpan) pageSpan.textContent = `Page ${state.tablePage} of ${totalPages}`;
  if (prevBtn) prevBtn.disabled = state.tablePage <= 1;
  if (nextBtn) nextBtn.disabled = state.tablePage >= totalPages;
}

// Dark / Light Theme Logic
function initTheme() {
  const saved = localStorage.getItem('theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function toggleTheme() {
  const curr = document.documentElement.getAttribute('data-theme');
  const next = curr === 'light' ? 'dark' : 'light';

  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('sales-dashboard-theme');
  updateThemeIcon(next);
  updateDashboardUI();
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('themeIcon');
  if (icon) {
    if (theme === 'light') {
      icon.className = 'fa-solid fa-sun';
      icon.style.color = '#f59e0b';
    } else {
      icon.className = 'fa-solid fa-moon';
      icon.style.color = 'inherit';
    }
  }
}