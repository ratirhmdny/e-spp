/**
 * Dashboard Handler - Debug Version
 * Handles dashboard data loading and rendering
 */

console.log('=== DASHBOARD SCRIPT LOADED ===');

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async function () {
    console.log('=== DOM CONTENT LOADED ===');

    // Check if Auth is defined
    if (typeof Auth === 'undefined') {
        console.error('❌ Auth object not found!');
        alert('ERROR: auth.js tidak dimuat! Cek console untuk detail.');
        hideSpinnerAndShowStats();
        return;
    }
    console.log('✅ Auth object found');

    // Check if ApiClient is defined
    if (typeof ApiClient === 'undefined') {
        console.error('❌ ApiClient not found!');
        alert('ERROR: api-client.js tidak dimuat! Cek console untuk detail.');
        hideSpinnerAndShowStats();
        return;
    }
    console.log('✅ ApiClient object found');

    // Get current user
    let user;
    try {
        user = Auth.getCurrentUser();
        console.log('✅ Current user:', user);
    } catch (error) {
        console.error('❌ Error getting current user:', error);
        hideSpinnerAndShowStats();
        return;
    }

    if (!user) {
        console.warn('⚠️ No user found in local storage, attempting to fetch from API...');
        try {
            user = await Auth.updateCurrentUser();
            if (user) {
                console.log('✅ User recovered from API');
            } else {
                throw new Error('Failed to recover user session');
            }
        } catch (error) {
            console.error('❌ Session recovery failed:', error);
            Auth.logout(); // Critical: Clear invalid session before redirecting
            window.location.href = 'login.html';
            return;
        }
    }

    // Update user info in UI
    try {
        updateUserInfo(user);
        console.log('✅ User info updated in UI');
    } catch (error) {
        console.error('❌ Error updating user info:', error);
    }

    // Load dashboard data
    console.log('📊 Starting to load dashboard stats...');
    await loadDashboardStats();

    // Load charts (only for admin/staff)
    if (user.role !== 'mahasiswa') {
        console.log('📈 User is admin/staff, loading charts...');

        // Check if Chart.js is loaded
        if (typeof Chart === 'undefined') {
            console.error('❌ Chart.js NOT LOADED! Charts will not display.');
            console.error('Make sure this script is included: https://cdn.jsdelivr.net/npm/chart.js');
        } else {
            console.log('✅ Chart.js is loaded');
            console.log('✅ Chart.js is loaded');
            await loadDashboardCharts();
        }
    } else {
        console.log('👨‍🎓 User is mahasiswa, skipping charts');
    }

    // Load widgets (logs & overdue)
    await loadDashboardWidgets();
});

/**
 * Hide spinner and show stats cards
 */
function hideSpinnerAndShowStats() {
    const spinner = document.getElementById('loadingSpinner');
    const statsCards = document.getElementById('statsCards');

    if (spinner) spinner.style.display = 'none';
    if (statsCards) statsCards.style.display = 'block';

    // Show appropriate stats section
    try {
        const user = Auth.getCurrentUser();
        if (user) {
            if (user.role === 'mahasiswa') {
                const mahasiswaStats = document.getElementById('mahasiswaStats');
                if (mahasiswaStats) {
                    mahasiswaStats.style.display = 'flex';
                    console.log('✅ Mahasiswa stats displayed');
                }
            } else {
                const adminStats = document.getElementById('adminStats');
                if (adminStats) {
                    adminStats.style.display = 'flex';
                    console.log('✅ Admin stats displayed');
                }
            }
        }
    } catch (error) {
        console.error('Error showing stats section:', error);
    }
}

/**
 * Update user info in UI
 */
function updateUserInfo(user) {
    // Update user name
    const userNameElements = document.querySelectorAll('.user-name');
    userNameElements.forEach(el => {
        el.textContent = user.full_name || user.username || 'User';
    });

    // Update user role
    const userRoleElements = document.querySelectorAll('.user-role');
    userRoleElements.forEach(el => {
        const roleText = user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'Unknown';
        el.textContent = roleText;
    });
}

/**
 * Load dashboard statistics
 */
async function loadDashboardStats() {
    console.log('📊 loadDashboardStats() called');

    try {
        console.log('🌐 Making API request to /dashboard/stats...');

        const response = await ApiClient.get('/dashboard/stats');

        console.log('📦 API Response received:', response);

        if (response && response.success) {
            console.log('✅ Stats loaded successfully');
            renderStats(response.data);
        } else {
            console.error('❌ Stats response not successful:', response);
            showError('Gagal memuat data statistik');
            showEmptyStats();
        }
    } catch (error) {
        console.error('❌ EXCEPTION in loadDashboardStats:', error);
        showError('Error: ' + (error.message || 'Unknown error'));
        showEmptyStats();
    } finally {
        console.log('🏁 Finalizing stats display');
        hideSpinnerAndShowStats();
    }
}

/**
 * Show empty stats when data fails to load
 */
function showEmptyStats() {
    console.log('📊 Showing empty stats');

    try {
        const user = Auth.getCurrentUser();

        if (user && user.role === 'mahasiswa') {
            updateStatCard('totalBills', '0');
            updateStatCard('paidBills', '0');
            updateStatCard('unpaidBills', '0');
            updateStatCard('totalPaid', formatCurrency(0));
            updateStatCard('totalDue', formatCurrency(0));
        } else {
            updateStatCard('totalUsers', '0');
            updateStatCard('totalPrograms', '0');
            updateStatCard('totalCollected', formatCurrency(0));
            updateStatCard('unpaidBills', '0');
        }
    } catch (error) {
        console.error('Error showing empty stats:', error);
    }
}

/**
 * Render statistics
 */
function renderStats(stats) {
    console.log('🎨 Rendering stats:', stats);

    try {
        const user = Auth.getCurrentUser();

        if (user.role === 'mahasiswa') {
            // Mahasiswa stats
            updateStatCard('totalBills', stats.total_bills || 0);
            updateStatCard('paidBills', stats.paid_bills || 0);
            updateStatCard('unpaidBills', stats.unpaid_bills || 0);
            updateStatCard('totalPaid', formatCurrency(stats.total_paid || 0));

            const totalDueEl = document.getElementById('totalDue');
            if (totalDueEl) {
                updateStatCard('totalDue', formatCurrency(stats.total_due || 0));
            }
        } else {
            // Admin/Staff stats
            updateStatCard('totalUsers', stats.total_users || 0);
            updateStatCard('totalPrograms', stats.total_programs || 0);
            updateStatCard('totalCollected', formatCurrency(stats.total_collected || 0));
            updateStatCard('unpaidBills', stats.unpaid_bills || 0);
        }

        console.log('✅ Stats rendered successfully');
    } catch (error) {
        console.error('❌ Error rendering stats:', error);
    }
}

/**
 * Update stat card value
 */
function updateStatCard(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    } else {
        console.warn(`⚠️ Element '${id}' not found in DOM`);
    }
}

/**
 * Load dashboard charts
 */
async function loadDashboardCharts() {
    console.log('📈 loadDashboardCharts() called');

    // Check canvas elements exist
    const monthCanvas = document.getElementById('paymentsMonthChart');
    const programCanvas = document.getElementById('paymentsProgramChart');

    if (!monthCanvas) {
        console.error('❌ paymentsMonthChart canvas not found in HTML!');
    }
    if (!programCanvas) {
        console.error('❌ paymentsProgramChart canvas not found in HTML!');
    }

    if (!monthCanvas && !programCanvas) {
        console.error('❌ No chart canvases found. Charts will not display.');
        return;
    }

    try {
        console.log('🌐 Making API request to /dashboard/charts...');

        const response = await ApiClient.get('/dashboard/charts');

        console.log('📦 Charts response:', response);

        if (response && response.success) {
            console.log('✅ Charts data loaded successfully');
            console.log('Charts data:', response.data);

            // Check if we have data
            const hasMonthData = response.data.payments_by_month && response.data.payments_by_month.length > 0;
            const hasProgramData = response.data.payments_by_program && response.data.payments_by_program.length > 0;

            console.log('Has month data:', hasMonthData, 'Count:', response.data.payments_by_month?.length);
            console.log('Has program data:', hasProgramData, 'Count:', response.data.payments_by_program?.length);

            if (!hasMonthData && !hasProgramData) {
                console.warn('⚠️ No chart data available (empty arrays)');
                showNoDataMessage();
            } else {
                renderCharts(response.data);

                // Show charts section
                const chartsSection = document.getElementById('chartsSection');
                if (chartsSection) {
                    chartsSection.style.display = 'flex';
                    console.log('✅ Charts section displayed');
                } else {
                    console.error('❌ chartsSection element not found!');
                }
            }
        } else {
            console.error('❌ Charts response not successful');
        }
    } catch (error) {
        console.error('❌ Failed to load charts:', error);
        console.error('Error details:', error.message);
    }
}

/**
 * Show message when no chart data available
 */
function showNoDataMessage() {
    const chartsSection = document.getElementById('chartsSection');
    if (chartsSection) {
        chartsSection.style.display = 'block';
        chartsSection.innerHTML = `
            <div class="col-12">
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    Belum ada data pembayaran untuk ditampilkan dalam grafik.
                </div>
            </div>
        `;
    }
}

/**
 * Render charts
 */
function renderCharts(data) {
    console.log('🎨 Rendering charts with data:', data);

    if (typeof Chart === 'undefined') {
        console.error('❌ Chart.js not loaded - cannot render charts');
        return;
    }

    // Render payments by month chart
    if (data.payments_by_month && data.payments_by_month.length > 0) {
        console.log('📊 Rendering month chart with', data.payments_by_month.length, 'data points');
        renderPaymentsByMonthChart(data.payments_by_month);
    } else {
        console.warn('⚠️ No payments_by_month data to render');
    }

    // Render payments by program chart
    if (data.payments_by_program && data.payments_by_program.length > 0) {
        console.log('📊 Rendering program chart with', data.payments_by_program.length, 'data points');
        renderPaymentsByProgramChart(data.payments_by_program);
    } else {
        console.warn('⚠️ No payments_by_program data to render');
    }
}

/**
 * Render payments by month chart
 */
/**
 * Render payments by month chart
 */
function renderPaymentsByMonthChart(data) {
    const canvas = document.getElementById('paymentsMonthChart');
    if (!canvas) {
        console.error('❌ Cannot render month chart - canvas not found');
        return;
    }

    // Ensure data is sorted by month
    data.sort((a, b) => a.month.localeCompare(b.month));

    const ctx = canvas.getContext('2d');
    const labels = data.map(item => {
        // Format month YYYY-MM to Month Year
        const [year, month] = item.month.split('-');
        const date = new Date(year, month - 1);
        return date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    });
    const amounts = data.map(item => parseFloat(item.total || 0));

    try {
        // Destroy existing chart if any
        if (window.monthChart instanceof Chart) {
            window.monthChart.destroy();
        }

        window.monthChart = new Chart(ctx, {
            type: 'bar', // Changed to bar for better visibility of monthly comparisons
            data: {
                labels: labels,
                datasets: [{
                    label: 'Total Pembayaran',
                    data: amounts,
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false, // Allow it to fill container
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += formatCurrency(context.parsed.y);
                                }
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function (value) {
                                return formatCurrency(value);
                            }
                        }
                    }
                }
            }
        });
        console.log('✅ Month chart created successfully');
    } catch (error) {
        console.error('❌ Error creating month chart:', error);
    }
}

/**
 * Render payments by program chart
 */
function renderPaymentsByProgramChart(data) {
    const canvas = document.getElementById('paymentsProgramChart');
    if (!canvas) {
        console.error('❌ Cannot render program chart - canvas not found');
        return;
    }

    const ctx = canvas.getContext('2d');
    const labels = data.map(item => item.program_name);
    const amounts = data.map(item => parseFloat(item.total_amount || 0));

    try {
        // Destroy existing chart if any
        if (window.programChart instanceof Chart) {
            window.programChart.destroy();
        }

        window.programChart = new Chart(ctx, {
            type: 'pie', // Changed to pie as requested
            data: {
                labels: labels,
                datasets: [{
                    data: amounts,
                    backgroundColor: [
                        '#FF6384',
                        '#36A2EB',
                        '#FFCE56',
                        '#4BC0C0',
                        '#9966FF',
                        '#FF9F40'
                    ],
                    hoverOffset: 4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'bottom'
                    },
                    tooltip: {
                        callbacks: {
                            label: function (context) {
                                let label = context.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed !== null) {
                                    label += formatCurrency(context.parsed);
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
        console.log('✅ Program chart created successfully');
    } catch (error) {
        console.error('❌ Error creating program chart:', error);
    }
}

/**
 * Format currency
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount || 0);
}

/**
 * Show error message
 */
function showError(message) {
    console.error('🚨 ERROR:', message);

    const alertDiv = document.createElement('div');
    alertDiv.className = 'alert alert-danger alert-dismissible fade show';
    alertDiv.style.margin = '20px';
    alertDiv.innerHTML = `
        <strong>Error!</strong> ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

    const container = document.querySelector('.container-fluid');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
    }
}

console.log('=== DASHBOARD SCRIPT INITIALIZED ===');

/**
 * Load dashboard widgets
 */
async function loadDashboardWidgets() {
    try {
        const response = await ApiClient.get('/dashboard/widgets');
        if (response.success) {
            renderWidgets(response.data);
        }
    } catch (error) {
        console.error('Failed to load widgets:', error);
    }
}

function renderWidgets(data) {
    const user = Auth.getCurrentUser();

    // Render Activity Logs
    const logSection = document.getElementById('activityLogSection');
    const logList = document.getElementById('activityLogList');

    if (user.role !== 'mahasiswa' && logSection && logList) {
        logSection.style.display = 'block';
        if (data.activity_logs && data.activity_logs.length > 0) {
            logList.innerHTML = data.activity_logs.map(log => `
                <div class="list-group-item">
                    <div class="d-flex w-100 justify-content-between">
                        <small class="text-muted"><i class="fas fa-user me-1"></i>${log.username || 'System'}</small>
                        <small class="text-muted"><i class="far fa-clock me-1"></i>${formatTimeAgo(log.created_at)}</small>
                    </div>
                    <p class="mb-1 text-sm font-weight-bold">${log.action.replace(/_/g, ' ').toUpperCase()}</p>
                    <small>${log.description}</small>
                </div>
            `).join('');
        } else {
            logList.innerHTML = '<div class="list-group-item text-center text-muted">Belum ada aktivitas.</div>';
        }
    } else if (logSection) {
        logSection.className = 'd-none'; // Hide for mahasiswa
    }

    // Render Overdue Bills
    const overdueList = document.getElementById('overdueBillsList');
    if (overdueList) {
        if (data.overdue_bills && data.overdue_bills.length > 0) {
            overdueList.innerHTML = data.overdue_bills.map(bill => `
                <div class="list-group-item">
                    <div class="d-flex w-100 justify-content-between">
                        <h6 class="mb-1 text-danger">${bill.bill_number || 'Tagihan'}</h6>
                        <span class="badge bg-danger rounded-pill">Overdue</span>
                    </div>
                    <p class="mb-1 small">${bill.program_name || ''}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        <small class="text-muted">Due: ${new Date(bill.due_date).toLocaleDateString('id-ID')}</small>
                        <strong class="text-dark">${formatCurrency(bill.amount)}</strong>
                    </div>
                </div>
            `).join('');
        } else {
            overdueList.innerHTML = `
                <div class="list-group-item text-center text-success py-4">
                    <i class="fas fa-check-circle fa-2x mb-2"></i>
                    <p class="mb-0">Tidak ada tagihan jatuh tempo.</p>
                </div>
            `;
        }
    }
}

function formatTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    if (seconds < 60) return 'Baru saja';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} menit yang lalu`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} jam yang lalu`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} hari yang lalu`;
    return date.toLocaleDateString('id-ID');
}