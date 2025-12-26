/**
 * Users Handler
 * Handles user management CRUD operations
 */

// Require admin or staff role
Auth.requireRole(['admin', 'staff']);

// State
let currentPage = 1;
let perPage = 10;
let searchQuery = '';
let users = [];
let programs = [];

// Initialize
document.addEventListener('DOMContentLoaded', async function () {
    // Load programs for dropdown
    await loadPrograms();

    // Load users
    await loadUsers();

    // Setup event listeners
    setupEventListeners();
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Search
    const searchInput = document.getElementById('searchUsers');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(async function (e) {
            searchQuery = e.target.value;
            currentPage = 1;
            await loadUsers();
        }, 500));
    }

    // Add user button
    const addUserBtn = document.getElementById('addUserBtn');
    if (addUserBtn) {
        addUserBtn.addEventListener('click', () => openUserModal());
    }

    // User form submission
    const userForm = document.getElementById('userForm');
    if (userForm) {
        userForm.addEventListener('submit', handleUserFormSubmit);
    }

    // Role change handler
    const roleSelect = document.getElementById('role');
    if (roleSelect) {
        roleSelect.addEventListener('change', handleRoleChange);
    }
}

/**
 * Load programs
 */
async function loadPrograms() {
    try {
        const response = await ApiClient.get('/programs', { per_page: 100 });
        if (response.success) {
            programs = response.data;
            populateProgramsDropdown();
        }
    } catch (error) {
        console.error('Failed to load programs:', error);
    }
}

/**
 * Populate programs dropdown
 */
function populateProgramsDropdown() {
    const programSelect = document.getElementById('program_id');
    if (!programSelect) return;

    programSelect.innerHTML = '<option value="">Pilih Program</option>';
    programs.forEach(program => {
        const option = document.createElement('option');
        option.value = program.id;
        option.textContent = program.program_name || program.name;
        programSelect.appendChild(option);
    });
}

/**
 * Load users
 */
async function loadUsers() {
    try {
        showLoading(true);

        const response = await ApiClient.get('/users', {
            page: currentPage,
            per_page: perPage,
            search: searchQuery
        });

        if (response.success) {
            users = response.data;
            renderUsersTable(users);
            renderPagination(response.pagination);
        }
    } catch (error) {
        console.error('Failed to load users:', error);
        showError('Failed to load users');
    } finally {
        showLoading(false);
        const usersCard = document.getElementById('usersCard');
        if (usersCard) usersCard.style.display = 'block';
    }
}

/**
 * Render users table
 */
function renderUsersTable(users) {
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;

    if (users.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">No users found</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = users.map((user, index) => `
        <tr>
            <td>${((currentPage - 1) * perPage) + index + 1}</td>
            <td>${escapeHtml(user.username)}</td>
            <td>${escapeHtml(user.full_name)}</td>
            <td>${escapeHtml(user.email)}</td>
            <td><span class="badge bg-${getRoleBadgeClass(user.role)}">${user.role}</span></td>
            <td><span class="badge bg-${user.status === 'active' ? 'success' : 'danger'}">${user.status}</span></td>
            <td>
                <button class="btn btn-sm btn-warning" onclick="editUser(${user.id})">
                    <i class="fas fa-edit"></i>
                </button>
                ${Auth.isAdmin() ? `
                <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.id}, '${escapeHtml(user.full_name)}')">
                    <i class="fas fa-trash"></i>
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

    // Previous button
    html += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage - 1}); return false;">Previous</a>
        </li>
    `;

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            html += `
                <li class="page-item ${i === currentPage ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="changePage(${i}); return false;">${i}</a>
                </li>
            `;
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            html += '<li class="page-item disabled"><span class="page-link">...</span></li>';
        }
    }

    // Next button
    html += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage + 1}); return false;">Next</a>
        </li>
    `;

    html += '</ul>';
    paginationContainer.innerHTML = html;
}

/**
 * Change page
 */
async function changePage(page) {
    currentPage = page;
    await loadUsers();
}

/**
 * Open user modal
 */
function openUserModal(userId = null) {
    const modalEl = document.getElementById('userModal');
    let modal = bootstrap.Modal.getInstance(modalEl);

    if (!modal) {
        modal = new bootstrap.Modal(modalEl);
    }

    const form = document.getElementById('userForm');
    const modalTitle = document.getElementById('userModalLabel');

    // Reset form
    form.reset();
    form.classList.remove('was-validated');
    document.getElementById('userId').value = '';

    if (userId) {
        modalTitle.textContent = 'Edit User';
        loadUserData(userId);
    } else {
        modalTitle.textContent = 'Add New User';
        document.getElementById('passwordGroup').style.display = 'block';
        document.getElementById('password').required = true;
    }

    modal.show();
}

/**
 * Load user data for editing
 */
async function loadUserData(userId) {
    try {
        const response = await ApiClient.get(`/users/${userId}`);

        if (response.success) {
            const user = response.data;

            document.getElementById('userId').value = user.id;
            document.getElementById('username').value = user.username;
            document.getElementById('email').value = user.email;
            document.getElementById('full_name').value = user.full_name;
            document.getElementById('role').value = user.role;
            document.getElementById('status').value = user.status;

            if (user.role === 'mahasiswa') {
                document.getElementById('nim').value = user.nim || '';
                document.getElementById('program_id').value = user.program_id || '';
                document.getElementById('mahasiswaFields').style.display = 'block';
            }

            // Password is optional for updates
            document.getElementById('passwordGroup').style.display = 'block';
            document.getElementById('password').required = false;
            document.getElementById('password').placeholder = 'Leave blank to keep current password';
        }
    } catch (error) {
        console.error('Failed to load user data:', error);
        showError('Failed to load user data');
    }
}

/**
 * Handle user form submission
 */
async function handleUserFormSubmit(e) {
    e.preventDefault();

    if (!this.checkValidity()) {
        e.stopPropagation();
        this.classList.add('was-validated');
        return;
    }

    const userId = document.getElementById('userId').value;
    const formData = {
        username: document.getElementById('username').value,
        email: document.getElementById('email').value,
        full_name: document.getElementById('full_name').value,
        role: document.getElementById('role').value,
        status: document.getElementById('status').value
    };

    const password = document.getElementById('password').value;
    if (password) {
        formData.password = password;
    }

    if (formData.role === 'mahasiswa') {
        formData.nim = document.getElementById('nim').value;
        formData.program_id = document.getElementById('program_id').value;
    }

    try {
        let response;
        if (userId) {
            response = await ApiClient.put(`/users/${userId}`, formData);
        } else {
            response = await ApiClient.post('/users', formData);
        }

        if (response.success) {
            showSuccess(userId ? 'User updated successfully' : 'User created successfully');

            const modalEl = document.getElementById('userModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) {
                modal.hide();
            }
            // bootstrap.Modal.getInstance(document.getElementById('userModal')).hide();
            await loadUsers();
        }
    } catch (error) {
        showError(error.message || 'Failed to save user');
    }
}

/**
 * Handle role change
 */
function handleRoleChange(e) {
    const mahasiswaFields = document.getElementById('mahasiswaFields');
    if (e.target.value === 'mahasiswa') {
        mahasiswaFields.style.display = 'block';
        document.getElementById('nim').required = true;
        document.getElementById('program_id').required = true;
    } else {
        mahasiswaFields.style.display = 'none';
        document.getElementById('nim').required = false;
        document.getElementById('program_id').required = false;
    }
}

/**
 * Edit user
 */
function editUser(userId) {
    openUserModal(userId);
}

/**
 * Delete user
 */
async function deleteUser(userId, userName) {
    if (!confirm(`Are you sure you want to delete user "${userName}"?`)) {
        return;
    }

    try {
        const response = await ApiClient.delete(`/users/${userId}`);
        if (response.success) {
            showSuccess('User deleted successfully');
            await loadUsers();
        }
    } catch (error) {
        console.error('Delete error:', error);
        // ApiClient throws errors with message property from backend response
        alert(error.message || 'Gagal menghapus user. Pastikan user tidak memiliki data tagihan/pembayaran.');
    }
}

/**
 * Utility functions
 */
function getRoleBadgeClass(role) {
    const classes = {
        'admin': 'danger',
        'staff': 'warning',
        'mahasiswa': 'info'
    };
    return classes[role] || 'secondary';
}

function showLoading(show) {
    const loader = document.getElementById('loadingSpinner');
    if (loader) {
        loader.style.display = show ? 'block' : 'none';
    }
}

function showError(message) {
    alert(message); // You can replace with a better notification system
}

function showSuccess(message) {
    alert(message); // You can replace with a better notification system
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

// Make functions globally available
window.changePage = changePage;
window.viewUser = viewUser;
window.editUser = editUser;
window.deleteUser = deleteUser;
