<?php
/**
 * Bills Controller
 * Handles CRUD operations for bills
 */

require_once __DIR__ . '/../classes/ApiResponse.php';
require_once __DIR__ . '/../classes/Router.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../functions/bill_functions.php';

class BillsController
{
    /**
     * Get all bills
     * GET /api/bills
     */
    public static function index()
    {
        $user = AuthMiddleware::authenticate();

        $params = Router::getQueryParams();

        $page = isset($params['page']) ? (int) $params['page'] : 1;
        $perPage = isset($params['per_page']) ? (int) $params['per_page'] : 10;
        $search = isset($params['search']) ? $params['search'] : '';

        // Filter by user if mahasiswa
        $userId = ($user['role'] === 'mahasiswa') ? $user['user_id'] : null;

        $bills = getBills($page, $perPage, $search, $userId);
        $total = countBills($search, $userId);

        ApiResponse::paginated($bills, $total, $page, $perPage, 'Bills retrieved successfully');
    }

    /**
     * Get single bill by ID
     * GET /api/bills/{id}
     */
    public static function show($id)
    {
        $user = AuthMiddleware::authenticate();

        $bill = getBillById($id);

        if (!$bill) {
            ApiResponse::notFound('Bill not found');
        }

        // Mahasiswa can only view their own bills
        if ($user['role'] === 'mahasiswa' && $bill['user_id'] != $user['user_id']) {
            ApiResponse::forbidden('You can only view your own bills');
        }

        ApiResponse::success($bill, 'Bill retrieved successfully');
    }

    /**
     * Create new bill
     * POST /api/bills
     */
    public static function store()
    {
        AuthMiddleware::staffOnly();

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validateBillData($data);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Get student info to get program_id
        $student = getUserById($data['user_id']);
        if (!$student) {
            ApiResponse::notFound('Student not found');
        }

        // Prepare data for DB function
        $description = $data['title'];
        if (!empty($data['description'])) {
            $description .= ' - ' . $data['description'];
        }

        $dbData = [
            'student_id' => $data['user_id'],
            'program_id' => $student['program_id'], // Get program from student
            'amount' => $data['amount'],
            'description' => $description,
            'due_date' => $data['due_date'],
            'status' => 'pending' // Default status
        ];

        $billId = createBill($dbData);

        if (!$billId) {
            ApiResponse::serverError('Failed to create bill');
        }

        $bill = getBillById($billId);

        ApiResponse::success($bill, 'Bill created successfully', 201);
    }

    /**
     * Update bill
     * PUT /api/bills/{id}
     */
    public static function update($id)
    {
        AuthMiddleware::staffOnly();

        $bill = getBillById($id);
        if (!$bill) {
            ApiResponse::notFound('Bill not found');
        }

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validateBillData($data, true);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Prepare update data
        $updateData = [
            'student_id' => $bill['student_id'],
            'program_id' => $bill['program_id'],
            'amount' => $data['amount'] ?? $bill['amount'],
            'description' => $bill['description'], // Default to existing
            'due_date' => $data['due_date'] ?? $bill['due_date'],
            'status' => $data['status'] ?? $bill['status']
        ];

        // Handle description/title update
        if (isset($data['title'])) {
            $updateData['description'] = $data['title'];
            if (!empty($data['description'])) {
                $updateData['description'] .= ' - ' . $data['description'];
            }
        } elseif (isset($data['description'])) {
            // If only description is passed but not title (unlikely with current frontend but safe to handle)
            // We might want to keep existing title logic or just update description if it's separate in DB? 
            // In bill_functions, description IS the title.
            // So we just default to the logic above.
        }

        // If user_id is changing, we need to update student_id and program_id
        if (isset($data['user_id']) && $data['user_id'] != $bill['student_id']) {
            $student = getUserById($data['user_id']);
            if ($student) {
                $updateData['student_id'] = $data['user_id'];
                $updateData['program_id'] = $student['program_id'];
            }
        }

        $result = updateBill($id, $updateData);

        if (!$result) {
            ApiResponse::serverError('Failed to update bill');
        }

        $updatedBill = getBillById($id);

        ApiResponse::success($updatedBill, 'Bill updated successfully');
    }

    /**
     * Delete bill
     * DELETE /api/bills/{id}
     */
    public static function destroy($id)
    {
        AuthMiddleware::adminOnly();

        $bill = getBillById($id);
        if (!$bill) {
            ApiResponse::notFound('Bill not found');
        }

        $result = deleteBill($id);

        if (!$result) {
            ApiResponse::serverError('Failed to delete bill');
        }

        ApiResponse::success(null, 'Bill deleted successfully', 204);
    }

    /**
     * Validate bill data
     */
    private static function validateBillData($data, $isUpdate = false)
    {
        $errors = [];

        if (!$isUpdate || isset($data['user_id'])) {
            if (empty($data['user_id'])) {
                $errors['user_id'] = 'User ID is required';
            }
        }

        if (!$isUpdate || isset($data['title'])) {
            if (empty($data['title'])) {
                $errors['title'] = 'Bill title is required';
            }
        }

        if (!$isUpdate || isset($data['amount'])) {
            if (empty($data['amount']) || $data['amount'] <= 0) {
                $errors['amount'] = 'Valid amount is required';
            }
        }

        if (!$isUpdate || isset($data['due_date'])) {
            if (empty($data['due_date'])) {
                $errors['due_date'] = 'Due date is required';
            }
        }

        return $errors;
    }
}
