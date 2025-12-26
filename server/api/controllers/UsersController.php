<?php
/**
 * Users Controller
 * Handles CRUD operations for users
 */

require_once __DIR__ . '/../classes/ApiResponse.php';
require_once __DIR__ . '/../classes/Router.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../functions/user_functions.php';

class UsersController
{
    /**
     * Get all users with pagination
     * GET /api/users
     */
    public static function index()
    {
        // Require admin or staff role
        AuthMiddleware::staffOnly();

        $params = Router::getQueryParams();

        $page = isset($params['page']) ? (int) $params['page'] : 1;
        $perPage = isset($params['per_page']) ? (int) $params['per_page'] : 10;
        $search = isset($params['search']) ? $params['search'] : '';

        // Get users
        $users = getUsers($page, $perPage, $search);
        $total = countUsers($search);

        // Process users data
        foreach ($users as &$user) {
            unset($user['password']);
            // Map is_active to status for frontend
            $user['status'] = isset($user['is_active']) && $user['is_active'] == 1 ? 'active' : 'inactive';
        }

        ApiResponse::paginated($users, $total, $page, $perPage, 'Users retrieved successfully');
    }

    /**
     * Get single user by ID
     * GET /api/users/{id}
     */
    public static function show($id)
    {
        $currentUser = AuthMiddleware::authenticate();

        // Users can only view their own data unless they're admin/staff
        if ($currentUser['role'] === 'mahasiswa' && $currentUser['user_id'] != $id) {
            ApiResponse::forbidden('You can only view your own data');
        }

        $user = getUserById($id);

        if (!$user) {
            ApiResponse::notFound('User not found');
        }

        // Remove password
        unset($user['password']);

        // Map status
        $user['status'] = isset($user['is_active']) && $user['is_active'] == 1 ? 'active' : 'inactive';

        ApiResponse::success($user, 'User retrieved successfully');
    }

    /**
     * Create new user
     * POST /api/users
     */
    public static function store()
    {
        // Require admin role
        AuthMiddleware::adminOnly();

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validateUserData($data);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Check availability
        if (usernameExists($data['username'])) {
            ApiResponse::error('Username already exists', 400);
        }
        if (emailExists($data['email'])) {
            ApiResponse::error('Email already exists', 400);
        }
        if ($data['role'] === 'mahasiswa' && !empty($data['nim']) && nimExists($data['nim'])) {
            ApiResponse::error('NIM already exists', 400);
        }

        // Map status to is_active
        $data['is_active'] = isset($data['status']) && $data['status'] === 'active' ? 1 : 0;

        // Hash password
        $data['password'] = password_hash($data['password'], PASSWORD_BCRYPT);

        // Create user
        $userId = createUser($data);

        if (!$userId) {
            ApiResponse::serverError('Failed to create user');
        }

        // Get created user
        $user = getUserById($userId);
        unset($user['password']);
        $user['status'] = $user['is_active'] == 1 ? 'active' : 'inactive';

        ApiResponse::success($user, 'User created successfully', 201);
    }

    /**
     * Update user
     * PUT /api/users/{id}
     */
    public static function update($id)
    {
        $currentUser = AuthMiddleware::authenticate();

        // Users can only update their own data unless they're admin
        if ($currentUser['role'] !== 'admin' && $currentUser['user_id'] != $id) {
            ApiResponse::forbidden('You can only update your own data');
        }

        // Check if user exists
        $user = getUserById($id);
        if (!$user) {
            ApiResponse::notFound('User not found');
        }

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validateUserData($data, true, $id);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Check availability (excluding current user)
        if (isset($data['username']) && usernameExists($data['username'], $id)) {
            ApiResponse::error('Username already exists', 400);
        }
        if (isset($data['email']) && emailExists($data['email'], $id)) {
            ApiResponse::error('Email already exists', 400);
        }
        if (isset($data['nim']) && !empty($data['nim']) && nimExists($data['nim'], $id)) {
            ApiResponse::error('NIM already exists', 400);
        }

        // Map status to is_active if provided
        if (isset($data['status'])) {
            $data['is_active'] = $data['status'] === 'active' ? 1 : 0;
        }

        // Hash password if provided
        if (!empty($data['password'])) {
            $data['password'] = password_hash($data['password'], PASSWORD_BCRYPT);
        } else {
            unset($data['password']);
        }

        // Non-admin users cannot change their role
        if ($currentUser['role'] !== 'admin') {
            unset($data['role']);
            unset($data['is_active']); // Non-admins can't change status
        }

        // Update user
        $result = updateUser($id, $data);

        if (!$result) {
            ApiResponse::serverError('Failed to update user');
        }

        // Get updated user
        $updatedUser = getUserById($id);
        unset($updatedUser['password']);
        $updatedUser['status'] = $updatedUser['is_active'] == 1 ? 'active' : 'inactive';

        ApiResponse::success($updatedUser, 'User updated successfully');
    }

    /**
     * Delete user
     * DELETE /api/users/{id}
     */
    public static function destroy($id)
    {
        // Require admin role
        AuthMiddleware::adminOnly();

        // Check if user exists
        $user = getUserById($id);
        if (!$user) {
            ApiResponse::notFound('User not found');
        }

        // Check for dependencies
        if (userHasDependencies($id)) {
            ApiResponse::error('Tidak dapat menghapus user: Mahasiswa memiliki data tagihan atau pembayaran.', 400);
        }

        // Delete user
        $result = deleteUser($id);

        if (!$result) {
            ApiResponse::serverError('Failed to delete user');
        }

        ApiResponse::success(null, 'User deleted successfully', 204);
    }

    /**
     * Validate user data
     * 
     * @param array $data User data
     * @param bool $isUpdate Whether this is an update operation
     * @param int $userId User ID (for updates)
     * @return array Validation errors
     */
    private static function validateUserData($data, $isUpdate = false, $userId = null)
    {
        $errors = [];

        // Username validation
        if (!$isUpdate || isset($data['username'])) {
            if (empty($data['username'])) {
                $errors['username'] = 'Username is required';
            } elseif (strlen($data['username']) < 3) {
                $errors['username'] = 'Username must be at least 3 characters';
            }
        }

        // Email validation
        if (!$isUpdate || isset($data['email'])) {
            if (empty($data['email'])) {
                $errors['email'] = 'Email is required';
            } elseif (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
                $errors['email'] = 'Invalid email format';
            }
        }

        // Password validation (required for create, optional for update)
        if (!$isUpdate) {
            if (empty($data['password'])) {
                $errors['password'] = 'Password is required';
            } elseif (strlen($data['password']) < 6) {
                $errors['password'] = 'Password must be at least 6 characters';
            }
        } elseif (isset($data['password']) && !empty($data['password'])) {
            if (strlen($data['password']) < 6) {
                $errors['password'] = 'Password must be at least 6 characters';
            }
        }

        // Full name validation
        if (!$isUpdate || isset($data['full_name'])) {
            if (empty($data['full_name'])) {
                $errors['full_name'] = 'Full name is required';
            }
        }

        // Role validation
        if (!$isUpdate || isset($data['role'])) {
            if (empty($data['role'])) {
                $errors['role'] = 'Role is required';
            } elseif (!in_array($data['role'], ['admin', 'staff', 'mahasiswa'])) {
                $errors['role'] = 'Invalid role';
            }
        }

        // NIM validation for mahasiswa
        if (isset($data['role']) && $data['role'] === 'mahasiswa') {
            if (empty($data['nim'])) {
                $errors['nim'] = 'NIM is required for mahasiswa';
            }
            if (empty($data['program_id'])) {
                $errors['program_id'] = 'Program is required for mahasiswa';
            }
        }

        return $errors;
    }
}
