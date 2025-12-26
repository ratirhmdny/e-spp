/**
 * Programs Handler
 * Handles program management CRUD operations
 */

// Require admin role
Auth.requireRole(['admin', 'staff']);

// State
let currentPage = 1;
let perPage = 10;
let searchQuery = '';
let programs = [];

// Initialize
document.addEventListener('DOMContentLoaded', async function () {
    await loadPrograms();
    setupEventListeners();
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    // Search
    const searchInput = document.getElementById('searchPrograms');
    if (searchInput) {
        searchInput.addEventListener('input', debounce(async function (e) {
            searchQuery = e.target.value;
            currentPage = 1;
            await loadPrograms();
        }, 500));
    }

    // Add program button
    const addProgramBtn = document.getElementById('addProgramBtn');
    if (addProgramBtn) {
        addProgramBtn.addEventListener('click', () => openProgramModal());
    }

    // Program form submission
    const programForm = document.getElementById('programForm');
    if (programForm) {
        programForm.addEventListener('submit', handleProgramFormSubmit);
    }
}

/**
 * Load programs
 */
async function loadPrograms() {
    try {
        showLoading(true);

        const response = await ApiClient.get('/programs', {
            page: currentPage,
            per_page: perPage,
            search: searchQuery
        });

        if (response.success) {
            programs = response.data;
            renderProgramsTable(programs);
            renderPagination(response.pagination);
            document.getElementById('programsCard').style.display = 'block';
        }
    } catch (error) {
        console.error('Failed to load programs:', error);
        showError('Gagal memuat data program');
    } finally {
        showLoading(false);
        // Always show the card container so user sees the table (even if empty) or error state
        const card = document.getElementById('programsCard');
        if (card) card.style.display = 'block';
    }
}

/**
 * Render programs table
 */
function renderProgramsTable(programs) {
    const tbody = document.getElementById('programsTableBody');
    if (!tbody) return;

    if (programs.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">Tidak ada data program</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = programs.map((program, index) => `
        <tr>
            <td>${((currentPage - 1) * perPage) + index + 1}</td>
            <td>${escapeHtml(program.program_code || program.code)}</td>
            <td>${escapeHtml(program.program_name || program.name)}</td>
            <td>${escapeHtml(program.description || '-')}</td>
            <td>
                <button class="btn btn-sm btn-warning" onclick="editProgram(${program.id})">
                    <i class="fas fa-edit"></i>
                </button>
                ${Auth.isAdmin() ? `
                <button class="btn btn-sm btn-danger" onclick="deleteProgram(${program.id}, '${escapeHtml(program.program_name || program.name)}')">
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

    html += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage - 1}); return false;">Previous</a>
        </li>
    `;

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
    await loadPrograms();
}

/**
 * Open program modal
 */
function openProgramModal(programId = null) {
    const modal = new bootstrap.Modal(document.getElementById('programModal'));
    const form = document.getElementById('programForm');
    const modalTitle = document.getElementById('programModalLabel');

    form.reset();
    form.classList.remove('was-validated');
    document.getElementById('programId').value = '';

    if (programId) {
        modalTitle.textContent = 'Edit Program';
        loadProgramData(programId);
    } else {
        modalTitle.textContent = 'Tambah Program';
    }

    modal.show();
}

/**
 * Load program data for editing
 */
async function loadProgramData(programId) {
    try {
        const response = await ApiClient.get(`/programs/${programId}`);

        if (response.success) {
            const program = response.data;

            document.getElementById('programId').value = program.id;
            document.getElementById('programId').value = program.id;
            document.getElementById('code').value = program.program_code || program.code;
            document.getElementById('name').value = program.program_name || program.name;
            document.getElementById('description').value = program.description || '';
        }
    } catch (error) {
        console.error('Failed to load program data:', error);
        showError('Gagal memuat data program');
    }
}

/**
 * Handle program form submission
 */
async function handleProgramFormSubmit(e) {
    e.preventDefault();

    if (!this.checkValidity()) {
        e.stopPropagation();
        this.classList.add('was-validated');
        return;
    }

    const programId = document.getElementById('programId').value;
    const formData = {
        code: document.getElementById('code').value,
        name: document.getElementById('name').value,
        description: document.getElementById('description').value
    };

    try {
        let response;
        if (programId) {
            response = await ApiClient.put(`/programs/${programId}`, formData);
        } else {
            response = await ApiClient.post('/programs', formData);
        }

        if (response.success) {
            showSuccess(programId ? 'Program berhasil diupdate' : 'Program berhasil ditambahkan');
            bootstrap.Modal.getInstance(document.getElementById('programModal')).hide();
            await loadPrograms();
        }
    } catch (error) {
        showError(error.message || 'Gagal menyimpan program');
    }
}

/**
 * Edit program
 */
function editProgram(programId) {
    openProgramModal(programId);
}

/**
 * Delete program
 */
async function deleteProgram(programId, programName) {
    if (!confirm(`Apakah Anda yakin ingin menghapus program "${programName}"?`)) {
        return;
    }

    try {
        const response = await ApiClient.delete(`/programs/${programId}`);
        if (response.success) {
            showSuccess('Program berhasil dihapus');
            await loadPrograms();
        }
    } catch (error) {
        showError(error.message || 'Gagal menghapus program');
    }
}

/**
 * Utility functions
 */
function showLoading(show) {
    const loader = document.getElementById('loadingSpinner');
    if (loader) {
        loader.style.display = show ? 'block' : 'none';
    }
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

// Make functions globally available
window.changePage = changePage;
window.editProgram = editProgram;
window.deleteProgram = deleteProgram;
