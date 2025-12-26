/**
 * Bills Handler
 * Handles bill management CRUD operations
 */

// Require staff or admin role
// Require any authenticated role
Auth.requireRole(['admin', 'staff', 'mahasiswa']);

// State
let currentPage = 1;
let perPage = 10;
let searchQuery = '';
let bills = [];
let users = [];

// Initialize
document.addEventListener('DOMContentLoaded', async function () {
    await loadUsers();
    await loadBills();

    // UI adjustments based on role
    if (!Auth.isAdmin() && !Auth.isStaff()) {
        const addBtn = document.getElementById('addBillBtn');
        if (addBtn) addBtn.style.display = 'none';
    }

    setupEventListeners();
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    const searchInput = document.getElementById('searchBills');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(async function (e) {
            searchQuery = e.target.value;
            currentPage = 1;
            await loadBills();
        }, 500));
    }

    const addBillBtn = document.getElementById('addBillBtn');
    if (addBillBtn) {
        addBillBtn.addEventListener('click', () => openBillModal());
    }

    const billForm = document.getElementById('billForm');
    if (billForm) {
        billForm.addEventListener('submit', handleBillFormSubmit);
    }
}

/**
 * Load users for dropdown
 */
async function loadUsers() {
    try {
        const response = await ApiClient.get('/users', { per_page: 100 });
        if (response.success) {
            users = response.data.filter(u => u.role === 'mahasiswa');
            populateUsersDropdown();
        }
    } catch (error) {
        console.error('Failed to load users:', error);
    }
}

/**
 * Populate users dropdown
 */
function populateUsersDropdown() {
    const userSelect = document.getElementById('user_id');
    if (!userSelect) return;

    userSelect.innerHTML = '<option value="">Pilih Mahasiswa</option>';
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = `${user.full_name} (${user.nim})`;
        userSelect.appendChild(option);
    });
}

/**
 * Load bills
 */
async function loadBills() {
    try {
        showLoading(true);

        const response = await ApiClient.get('/bills', {
            page: currentPage,
            per_page: perPage,
            search: searchQuery
        });

        if (response.success) {
            bills = response.data;
            renderBillsTable(bills);
            renderPagination(response.pagination);
            document.getElementById('billsCard').style.display = 'block';
        }
    } catch (error) {
        console.error('Failed to load bills:', error);
        showError('Gagal memuat data tagihan');
    } finally {
        showLoading(false);
    }
}

/**
 * Render bills table
 */
function renderBillsTable(bills) {
    const tbody = document.getElementById('billsTableBody');
    if (!tbody) return;

    if (bills.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">Tidak ada data tagihan</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = bills.map((bill, index) => `
        <tr>
            <td>${((currentPage - 1) * perPage) + index + 1}</td>
            <td>${escapeHtml(bill.student_name || bill.user_id)}</td>
            <td>${escapeHtml(bill.title)}</td>
            <td>${formatCurrency(bill.amount)}</td>
            <td>${formatDate(bill.due_date)}</td>
            <td><span class="badge bg-${getStatusBadge(bill.status)}">${bill.status}</span></td>
            <td>
                ${(Auth.isAdmin() || Auth.isStaff()) ? `
                <button class="btn btn-sm btn-warning" onclick="editBill(${bill.id})">
                    <i class="fas fa-edit"></i>
                </button>
                ` : ''}
                ${Auth.isAdmin() ? `
                <button class="btn btn-sm btn-danger" onclick="deleteBill(${bill.id}, '${escapeHtml(bill.title)}')">
                    <i class="fas fa-trash"></i>
                </button>
                ` : ''}
                ${(!Auth.isAdmin() && !Auth.isStaff()) ? `
                <button class="btn btn-sm btn-info" onclick="viewBill(${bill.id})">
                    <i class="fas fa-eye"></i>
                </button>
                ` : ''}
            </td>
        </tr>
    `).join('');
}

/**
 * Render pagination
 */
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
    await loadBills();
}

function openBillModal(billId = null) {
    const modalEl = document.getElementById('billModal');
    let modal = bootstrap.Modal.getInstance(modalEl);

    if (!modal) {
        modal = new bootstrap.Modal(modalEl);
    }

    const form = document.getElementById('billForm');
    const modalTitle = document.getElementById('billModalLabel');

    form.reset();
    form.classList.remove('was-validated');
    document.getElementById('billId').value = '';

    if (billId) {
        modalTitle.textContent = 'Edit Tagihan';
        loadBillData(billId);
    } else {
        modalTitle.textContent = 'Tambah Tagihan';
    }

    modal.show();
}

function viewBill(billId) {
    const modalEl = document.getElementById('billModal');
    let modal = bootstrap.Modal.getInstance(modalEl);

    if (!modal) {
        modal = new bootstrap.Modal(modalEl);
    }

    const form = document.getElementById('billForm');
    const modalTitle = document.getElementById('billModalLabel');
    const submitBtn = form.querySelector('button[type="submit"]');

    form.reset();
    document.getElementById('billId').value = billId;
    modalTitle.textContent = 'Detail Tagihan';

    // Hide submit button for view only
    if (submitBtn) submitBtn.style.display = 'none';

    // Disable all inputs
    const inputs = form.querySelectorAll('input, select, textarea');
    inputs.forEach(input => input.disabled = true);

    loadBillData(billId);
    modal.show();

    // Restore state when modal is hidden
    document.getElementById('billModal').addEventListener('hidden.bs.modal', function () {
        if (submitBtn) submitBtn.style.display = 'block';
        inputs.forEach(input => input.disabled = false);
    }, { once: true });
}

async function loadBillData(billId) {
    try {
        const response = await ApiClient.get(`/bills/${billId}`);
        if (response.success) {
            const bill = response.data;
            document.getElementById('billId').value = bill.id;
            document.getElementById('user_id').value = bill.user_id;
            document.getElementById('title').value = bill.title;
            document.getElementById('description').value = bill.description || '';
            document.getElementById('amount').value = bill.amount;
            document.getElementById('due_date').value = bill.due_date;
            document.getElementById('status').value = bill.status;
        }
    } catch (error) {
        console.error('Failed to load bill data:', error);
        showError('Gagal memuat data tagihan');
    }
}

async function handleBillFormSubmit(e) {
    e.preventDefault();

    if (!this.checkValidity()) {
        e.stopPropagation();
        this.classList.add('was-validated');
        return;
    }

    const billId = document.getElementById('billId').value;
    const formData = {
        user_id: document.getElementById('user_id').value,
        title: document.getElementById('title').value,
        description: document.getElementById('description').value,
        amount: parseFloat(document.getElementById('amount').value),
        due_date: document.getElementById('due_date').value,
        status: document.getElementById('status').value
    };

    try {
        let response;
        if (billId) {
            response = await ApiClient.put(`/bills/${billId}`, formData);
        } else {
            response = await ApiClient.post('/bills', formData);
        }

        if (response.success) {
            showSuccess(billId ? 'Tagihan berhasil diupdate' : 'Tagihan berhasil ditambahkan');

            const modalEl = document.getElementById('billModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) {
                modal.hide();
            }
            // bootstrap.Modal.getInstance(document.getElementById('billModal')).hide();
            await loadBills();
        }
    } catch (error) {
        showError(error.message || 'Gagal menyimpan tagihan');
    }
}

function editBill(billId) {
    openBillModal(billId);
}

async function deleteBill(billId, billTitle) {
    if (!confirm(`Apakah Anda yakin ingin menghapus tagihan "${billTitle}"?`)) {
        return;
    }

    try {
        const response = await ApiClient.delete(`/bills/${billId}`);
        if (response.success) {
            showSuccess('Tagihan berhasil dihapus');
            await loadBills();
        }
    } catch (error) {
        showError(error.message || 'Gagal menghapus tagihan');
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

function getStatusBadge(status) {
    const badges = {
        'paid': 'success',
        'unpaid': 'danger',
        'pending': 'warning'
    };
    return badges[status] || 'secondary';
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
window.editBill = editBill;
window.deleteBill = deleteBill;
