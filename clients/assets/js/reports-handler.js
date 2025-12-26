/**
 * Reports Handler
 * Handles report generation and display
 */

// Initialize
document.addEventListener('DOMContentLoaded', async function () {
    // Only proceed if we are on the reports page
    if (!document.getElementById('reportsData')) return;

    // Load initial data
    await loadPrograms();

    // Set default dates
    setDefaultDates();

    // Load initial report
    await loadReport();

    // Filter form
    const filterForm = document.getElementById('filterForm');
    if (filterForm) {
        filterForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await loadReport();
        });
    }
});

/**
 * Set default dates (first day of month to today)
 */
function setDefaultDates() {
    const dateStart = document.querySelector('input[name="date_start"]');
    const dateEnd = document.querySelector('input[name="date_end"]');

    if (dateStart && !dateStart.value) {
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        // Correct timezone offset issue by using local date string logic
        const offset = firstDay.getTimezoneOffset();
        const localFirstDay = new Date(firstDay.getTime() - (offset * 60 * 1000));
        dateStart.value = localFirstDay.toISOString().split('T')[0];
    }

    if (dateEnd && !dateEnd.value) {
        const now = new Date();
        const offset = now.getTimezoneOffset();
        const localNow = new Date(now.getTime() - (offset * 60 * 1000));
        dateEnd.value = localNow.toISOString().split('T')[0];
    }
}

/**
 * Load programs for dropdown
 */
async function loadPrograms() {
    try {
        const response = await ApiClient.get('/programs', { per_page: 100 });
        const select = document.querySelector('select[name="program_id"]');

        if (response.success && select) {
            response.data.forEach(p => {
                const option = document.createElement('option');
                option.value = p.id;
                option.textContent = p.program_name; // Fixed: API returns program_name
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Failed to load programs:', error);
    }
}

/**
 * Load Report Data
 */
async function loadReport() {
    showLoading(true);

    try {
        const form = document.getElementById('filterForm');
        const formData = new FormData(form);
        const params = {};
        formData.forEach((value, key) => params[key] = value);

        // Determine which report to load based on page context
        let endpoint = '/reports/payments';
        const isStudentReport = document.getElementById('studentReportTableBody');

        if (isStudentReport) {
            endpoint = '/reports/students';
        }

        const response = await ApiClient.get(endpoint, params);

        if (response.success) {
            if (isStudentReport) {
                renderStudentTable(response.data.students);
                renderStudentSummary(response.data.summary);
            } else {
                renderTable(response.data.payments);
                renderSummary(response.data.summary);
            }
            updateFilterInfo(params);
        } else {
            showError('Gagal memuat laporan');
        }
    } catch (error) {
        console.error('Report error:', error);
        showError('Terjadi kesalahan server');
    } finally {
        showLoading(false);
    }
}

function renderStudentTable(students) {
    const tbody = document.getElementById('studentReportTableBody');
    if (!tbody) return;

    if (students.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center py-4">Tidak ada data mahasiswa</td></tr>`;
        return;
    }

    tbody.innerHTML = students.map(s => `
        <tr>
            <td>${s.nim || '-'}</td>
            <td>${s.full_name}</td>
            <td>${s.program_name || '-'}</td>
            <td>${s.email}</td>
            <td>${s.phone || '-'}</td>
            <td><span class="badge bg-primary">${s.total_bills} Tagihan</span></td>
            <td><span class="badge bg-success">${s.paid_bills} Lunas</span></td>
            <td>
                <span class="badge bg-${s.is_active ? 'success' : 'secondary'}">
                    ${s.is_active ? 'Aktif' : 'Nonaktif'}
                </span>
            </td>
        </tr>
    `).join('');
}

function renderStudentSummary(summary) {
    // Basic stats
    const totalEl = document.getElementById('summaryTotalStudents');
    const activeEl = document.getElementById('summaryActive');
    const inactiveEl = document.getElementById('summaryInactive');

    if (totalEl) totalEl.textContent = summary.total_students;
    if (activeEl) activeEl.textContent = summary.active_count;
    if (inactiveEl) inactiveEl.textContent = summary.inactive_count;

    // Distribution list
    const distList = document.getElementById('programDistributionList');
    if (distList && summary.program_distribution) {
        distList.innerHTML = Object.entries(summary.program_distribution).map(([prog, count]) => `
            <div class="list-group-item d-flex justify-content-between align-items-center">
                ${prog}
                <span class="badge bg-primary rounded-pill">${count}</span>
            </div>
        `).join('');
    }

    // Update progress bar
    const progressText = document.getElementById('activePercentageText');
    const progressBar = document.getElementById('activeProgressBar');

    if (progressText && progressBar && summary.total_students > 0) {
        const percent = ((summary.active_count / summary.total_students) * 100).toFixed(1);
        progressText.textContent = percent + '%';
        progressBar.style.width = percent + '%';
    }
}

/**
 * Render Table (Payments)
 */
function renderTable(payments) {
    const tbody = document.getElementById('reportTableBody');
    if (!tbody) return;

    if (payments.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="text-center py-4">
                    <i class="fas fa-info-circle me-2"></i>Tidak ada data pembayaran ditemukan.
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = payments.map(p => `
        <tr>
            <td>${p.payment_number}</td>
            <td>${p.nim || '-'}</td>
            <td>${p.full_name}</td>
            <td>${p.program_name || '-'}</td>
            <td>${p.bill_number}</td>
            <td>${formatCurrency(p.bill_amount)}</td>
            <td>${formatCurrency(p.payment_amount)}</td>
            <td><span class="badge bg-info">${p.payment_method}</span></td>
            <td>
                <span class="badge bg-${getStatusBadge(p.status)}">
                    ${p.status}
                </span>
            </td>
            <td>${formatDate(p.payment_date)}</td>
        </tr>
    `).join('');
}

/**
 * Render Summary Cards
 */
function renderSummary(summary) {
    document.getElementById('summaryTotalCount').textContent = summary.total_count;
    document.getElementById('summaryConfirmed').textContent = summary.confirmed_count;
    document.getElementById('summaryPending').textContent = summary.pending_count;
    document.getElementById('summaryTotalAmount').textContent = formatCurrency(summary.total_amount);
}

/**
 * Update Filter Info
 */
function updateFilterInfo(params) {
    const infoDiv = document.getElementById('activeFilters');
    if (!infoDiv) return;

    let filters = [];
    if (params.date_start && params.date_end) {
        filters.push(`Periode: ${params.date_start} s/d ${params.date_end}`);
    }
    if (params.status) {
        filters.push(`Status: ${params.status}`);
    }
    // Note: Program name is harder to get from ID without looking up select again, skipping for simplicity

    if (filters.length > 0) {
        infoDiv.innerHTML = `<strong>Filter Aktif:</strong> ${filters.join(' | ')}`;
        infoDiv.style.display = 'block';
    } else {
        infoDiv.style.display = 'none';
    }
}

/**
 * Utilities
 */
function formatCurrency(val) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(val);
}

function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('id-ID');
}

function getStatusBadge(status) {
    if (status === 'confirmed') return 'success';
    if (status === 'pending') return 'warning';
    return 'danger';
}

function showLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    const content = document.getElementById('reportContent');
    if (spinner) spinner.style.display = show ? 'block' : 'none';
    if (content) content.style.display = show ? 'none' : 'block';
}

function showError(msg) {
    alert(msg);
}
