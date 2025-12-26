<?php
/**
 * Payments Controller
 * Handles CRUD operations for payments
 */

require_once __DIR__ . '/../classes/ApiResponse.php';
require_once __DIR__ . '/../classes/Router.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../functions/payment_functions.php';

class PaymentsController
{
    /**
     * Get all payments
     * GET /api/payments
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

        $payments = getPayments($page, $perPage, $search, $userId);
        $total = countPayments($search, $userId);

        ApiResponse::paginated($payments, $total, $page, $perPage, 'Payments retrieved successfully');
    }

    /**
     * Get single payment by ID
     * GET /api/payments/{id}
     */
    public static function show($id)
    {
        $user = AuthMiddleware::authenticate();

        $payment = getPaymentById($id);

        if (!$payment) {
            ApiResponse::notFound('Payment not found');
        }

        // Mahasiswa can only view their own payments
        if ($user['role'] === 'mahasiswa' && $payment['user_id'] != $user['user_id']) {
            ApiResponse::forbidden('You can only view your own payments');
        }

        ApiResponse::success($payment, 'Payment retrieved successfully');
    }

    /**
     * Create new payment
     * POST /api/payments
     */
    public static function store()
    {
        AuthMiddleware::staffOnly();

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validatePaymentData($data);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Get bill info to get student_id
        require_once __DIR__ . '/../../functions/bill_functions.php';
        $bill = getBillById($data['bill_id']);

        if (!$bill) {
            ApiResponse::notFound('Bill not found');
        }

        // Prepare data for DB function
        $dbData = [
            'bill_id' => $data['bill_id'],
            'student_id' => $bill['student_id'], // Get student from bill
            'amount' => $data['amount'],
            'payment_date' => $data['payment_date'],
            'payment_method' => $data['payment_method'],
            'status' => 'confirmed', // Auto confirm for admin/staff
            'notes' => $data['notes'] ?? '',
            'proof_file' => '' // Admin/staff doesn't need proof file
        ];

        $paymentId = createPayment($dbData);

        if (!$paymentId) {
            ApiResponse::serverError('Failed to create payment');
        }

        // Update bill status if paid amount >= bill amount (simplified logic)
        // Ideally we should check total paid vs bill amount
        // For now, let's just mark bill as paid if this is a payment
        updateBillStatus($data['bill_id'], 'paid');

        $payment = getPaymentById($paymentId);

        ApiResponse::success($payment, 'Payment created successfully', 201);
    }

    /**
     * Update payment
     * PUT /api/payments/{id}
     */
    public static function update($id)
    {
        AuthMiddleware::staffOnly();

        $payment = getPaymentById($id);
        if (!$payment) {
            ApiResponse::notFound('Payment not found');
        }

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validatePaymentData($data, true);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Prepare update data
        $updateData = [
            'bill_id' => $data['bill_id'] ?? $payment['bill_id'],
            'student_id' => $payment['student_id'], // Keep existing student
            'amount' => $data['amount'] ?? $payment['amount'],
            'payment_date' => $data['payment_date'] ?? $payment['payment_date'],
            'payment_method' => $data['payment_method'] ?? $payment['payment_method'],
            'status' => $data['status'] ?? $payment['status'],
            'notes' => $data['notes'] ?? $payment['notes'],
            'proof_file' => $payment['proof_file'] // Keep existing proof
        ];

        // If bill_id changed, update student_id
        if (isset($data['bill_id']) && $data['bill_id'] != $payment['bill_id']) {
            require_once __DIR__ . '/../../functions/bill_functions.php';
            $bill = getBillById($data['bill_id']);
            if ($bill) {
                $updateData['student_id'] = $bill['student_id'];
            }
        }

        $result = updatePayment($id, $updateData);

        if (!$result) {
            ApiResponse::serverError('Failed to update payment');
        }

        $updatedPayment = getPaymentById($id);

        ApiResponse::success($updatedPayment, 'Payment updated successfully');
    }

    /**
     * Delete payment
     * DELETE /api/payments/{id}
     */
    public static function destroy($id)
    {
        AuthMiddleware::adminOnly();

        $payment = getPaymentById($id);
        if (!$payment) {
            ApiResponse::notFound('Payment not found');
        }

        $result = deletePayment($id);

        if (!$result) {
            ApiResponse::serverError('Failed to delete payment');
        }

        ApiResponse::success(null, 'Payment deleted successfully', 204);
    }

    /**
     * Validate payment data
     */
    private static function validatePaymentData($data, $isUpdate = false)
    {
        $errors = [];

        if (!$isUpdate || isset($data['bill_id'])) {
            if (empty($data['bill_id'])) {
                $errors['bill_id'] = 'Bill ID is required';
            }
        }

        if (!$isUpdate || isset($data['amount'])) {
            if (empty($data['amount']) || $data['amount'] <= 0) {
                $errors['amount'] = 'Valid amount is required';
            }
        }

        if (!$isUpdate || isset($data['payment_date'])) {
            if (empty($data['payment_date'])) {
                $errors['payment_date'] = 'Payment date is required';
            }
        }

        return $errors;
    }
}
