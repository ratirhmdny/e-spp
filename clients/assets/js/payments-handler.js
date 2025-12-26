/**
 * Payments Handler
 * Handles payment management CRUD operations
 */

// Require staff or admin role
// Require any authenticated role
Auth.requireRole(['admin', 'staff', 'mahasiswa']);

// State
let currentPage = 1;
let perPage = 10;
let searchQuery = '';
let payments = [];
let bills = [];

// Initialize
document.addEventListener('DOMContentLoaded', async function () {
    await loadBills();
    await loadBills();
    await loadPayments();

    // UI adjustments based on role
    if (!Auth.isAdmin() && !Auth.isStaff()) {
        const addBtn = document.getElementById('addPaymentBtn');
        if (addBtn) addBtn.style.display = 'none';
    }

    setupEventListeners();
});

function setupEventListeners() {
    const searchInput = document.getElementById('searchPayments');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(async function (e) {
            searchQuery = e.target.value;
            currentPage = 1;
            await loadPayments();
        }, 500));
    }

    const addPaymentBtn = document.getElementById('addPaymentBtn');
    if (addPaymentBtn) {
        addPaymentBtn.addEventListener('click', () => openPaymentModal());
    }

    const paymentForm = document.getElementById('paymentForm');
    if (paymentForm) {
        paymentForm.addEventListener('submit', handlePaymentFormSubmit);
    }
}

async function loadBills() {
    try {
        const response = await ApiClient.get('/bills', { per_page: 100, status: 'unpaid' });
        if (response.success) {
            bills = response.data;
            populateBillsDropdown();
        }
    } catch (error) {
        console.error('Failed to load bills:', error);
    }
}

function populateBillsDropdown() {
    const billSelect = document.getElementById('bill_id');
    if (!billSelect) return;

    billSelect.innerHTML = '<option value="">Pilih Tagihan</option>';
    bills.forEach(bill => {
        const option = document.createElement('option');
        option.value = bill.id;
        option.textContent = `${bill.title} - ${formatCurrency(bill.amount)} (${bill.student_name || bill.user_id})`;
        billSelect.appendChild(option);
    });
}

async function loadPayments() {
    try {
        showLoading(true);

        const response = await ApiClient.get('/payments', {
            page: currentPage,
            per_page: perPage,
            search: searchQuery
        });

        if (response.success) {
            payments = response.data;
            renderPaymentsTable(payments);
            renderPagination(response.pagination);
            document.getElementById('paymentsCard').style.display = 'block';
        }
    } catch (error) {
        console.error('Failed to load payments:', error);
        showError('Gagal memuat data pembayaran');
    } finally {
        showLoading(false);
    }
}

function renderPaymentsTable(payments) {
    const tbody = document.getElementById('paymentsTableBody');
    if (!tbody) return;

    if (payments.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center">Tidak ada data pembayaran</td></tr>`;
        return;
    }

    tbody.innerHTML = payments.map((payment, index) => `
        <tr>
            <td>${((currentPage - 1) * perPage) + index + 1}</td>
            <td>${escapeHtml(payment.student_name || payment.bill_id)}</td>
            <td>${escapeHtml(payment.bill_title || '-')}</td>
            <td>${formatCurrency(payment.amount)}</td>
            <td>${formatDate(payment.payment_date)}</td>
            <td>${escapeHtml(payment.payment_method || '-')}</td>
            <td>
                ${(Auth.isAdmin() || Auth.isStaff()) ? `
                <button class="btn btn-sm btn-warning" onclick="editPayment(${payment.id})">
                    <i class="fas fa-edit"></i>
                </button>
                ` : ''}
                ${Auth.isAdmin() ? `
                <button class="btn btn-sm btn-danger" onclick="deletePayment(${payment.id})">
                    <i class="fas fa-trash"></i>
                </button>
                ` : ''}
                ${(!Auth.isAdmin() && !Auth.isStaff()) ? `
                <button class="btn btn-sm btn-info" onclick="viewPayment(${payment.id})">
                    <i class="fas fa-eye"></i>
                </button>
                ` : ''}
            </td>
        </tr>
    `).join('');
}

function renderPagination(pagination) {
    const paginationContainer = document.getElementById('pagination');
    if (!paginationContainer) return;

    const totalPages = pagination.total_pages;
    if (totalPages <= 1) {
        paginationContainer.innerHTML = '';
        return;
    }

    let html = '<ul class="pagination">';
    html += `<li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="changePage(${currentPage - 1}); return false;">Previous</a>
    </li>`;

    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `<li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changePage(${i}); return false;">${i}</a>
            </li>`;
        }
    }

    html += `<li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
        <a class="page-link" href="#" onclick="changePage(${currentPage + 1}); return false;">Next</a>
    </li></ul>`;

    paginationContainer.innerHTML = html;
}

async function changePage(page) {
    currentPage = page;
    await loadPayments();
}

function openPaymentModal(paymentId = null) {
    const modal = new bootstrap.Modal(document.getElementById('paymentModal'));
    const form = document.getElementById('paymentForm');
    const modalTitle = document.getElementById('paymentModalLabel');

    form.reset();
    form.classList.remove('was-validated');
    document.getElementById('paymentId').value = '';

    // Set default payment date to today
    document.getElementById('payment_date').value = new Date().toISOString().split('T')[0];

    if (paymentId) {
        modalTitle.textContent = 'Edit Pembayaran';
        loadPaymentData(paymentId);
    } else {
        modalTitle.textContent = 'Tambah Pembayaran';
    }

    modal.show();
}

function viewPayment(paymentId) {
    const modal = new bootstrap.Modal(document.getElementById('paymentModal'));
    const form = document.getElementById('paymentForm');
    const modalTitle = document.getElementById('paymentModalLabel');
    const submitBtn = form.querySelector('button[type="submit"]');

    form.reset();
    document.getElementById('paymentId').value = paymentId;
    modalTitle.textContent = 'Detail Pembayaran';

    // Hide submit button for view only
    if (submitBtn) submitBtn.style.display = 'none';

    // Disable all inputs
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => input.disabled = true);

    loadPaymentData(paymentId);
    modal.show();

    // Restore state when modal is hidden
    document.getElementById('paymentModal').addEventListener('hidden.bs.modal', function () {
        if (submitBtn) submitBtn.style.display = 'block';
        inputs.forEach(input => input.disabled = false);
    }, { once: true });
}

async function loadPaymentData(paymentId) {
    try {
        const response = await ApiClient.get(`/payments/${paymentId}`);
        if (response.success) {
            const payment = response.data;
            document.getElementById('paymentId').value = payment.id;
            document.getElementById('bill_id').value = payment.bill_id;
            document.getElementById('amount').value = payment.amount;
            document.getElementById('payment_date').value = payment.payment_date;
            document.getElementById('payment_method').value = payment.payment_method || '';
            document.getElementById('notes').value = payment.notes || '';
        }
    } catch (error) {
        console.error('Failed to load payment data:', error);
        showError('Gagal memuat data pembayaran');
    }
}

async function handlePaymentFormSubmit(e) {
    e.preventDefault();

    if (!this.checkValidity()) {
        e.stopPropagation();
        this.classList.add('was-validated');
        return;
    }

    const paymentId = document.getElementById('paymentId').value;
    const formData = {
        bill_id: document.getElementById('bill_id').value,
        amount: parseFloat(document.getElementById('amount').value),
        payment_date: document.getElementById('payment_date').value,
        payment_method: document.getElementById('payment_method').value,
        notes: document.getElementById('notes').value
    };

    try {
        let response;
        if (paymentId) {
            response = await ApiClient.put(`/payments/${paymentId}`, formData);
        } else {
            response = await ApiClient.post('/payments', formData);
        }

        if (response.success) {
            showSuccess(paymentId ? 'Pembayaran berhasil diupdate' : 'Pembayaran berhasil ditambahkan');
            bootstrap.Modal.getInstance(document.getElementById('paymentModal')).hide();
            await loadPayments();
            await loadBills(); // Reload bills to update unpaid list
        }
    } catch (error) {
        showError(error.message || 'Gagal menyimpan pembayaran');
    }
}

function editPayment(paymentId) {
    openPaymentModal(paymentId);
}

async function deletePayment(paymentId) {
    if (!confirm('Apakah Anda yakin ingin menghapus pembayaran ini?')) {
        return;
    }

    try {
        const response = await ApiClient.delete(`/payments/${paymentId}`);
        if (response.success) {
            showSuccess('Pembayaran berhasil dihapus');
            await loadPayments();
        }
    } catch (error) {
        showError(error.message || 'Gagal menghapus pembayaran');
    }
}

function formatCurrency(amount) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('id-ID');
}

function showLoading(show) {
    const loader = document.getElementById('loadingSpinner');
    if (loader) loader.style.display = show ? 'block' : 'none';
}

function showError(message) {
    alert(message);
}

function showSuccess(message) {
    alert(message);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

window.changePage = changePage;
window.editPayment = editPayment;
window.deletePayment = deletePayment;
