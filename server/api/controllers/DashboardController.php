<?php
/**
 * Dashboard Controller
 * Handles dashboard statistics and data
 */

require_once __DIR__ . '/../classes/ApiResponse.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../config/database.php';

class DashboardController
{
    /**
     * Get dashboard statistics
     * GET /api/dashboard/stats
     */
    public static function stats()
    {
        $user = AuthMiddleware::authenticate();

        $db = getDBConnection();

        if ($user['role'] === 'mahasiswa') {
            // Mahasiswa dashboard stats
            $stats = self::getMahasiswaStats($db, $user['user_id']);
        } else {
            // Admin/Staff dashboard stats
            $stats = self::getAdminStats($db);
        }

        ApiResponse::success($stats, 'Dashboard statistics retrieved successfully');
    }

    /**
     * Get chart data for dashboard
     * GET /api/dashboard/charts
     */
    public static function charts()
    {
        $user = AuthMiddleware::staffOnly();

        $db = getDBConnection();

        try {
            // Get payment statistics by month
            $sql = "SELECT 
                        DATE_FORMAT(payment_date, '%Y-%m') as month,
                        COUNT(*) as count,
                        COALESCE(SUM(amount), 0) as total
                    FROM payments
                    WHERE payment_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
                    GROUP BY DATE_FORMAT(payment_date, '%Y-%m')
                    ORDER BY month ASC";

            $stmt = $db->prepare($sql);
            $stmt->execute();
            $paymentsByMonth = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Get payments by program - Simplified query
            // Use LEFT JOINs correctly to ensure programs show up even if 0 payments, 
            // but we only want top programs with payments usually.
            // Let's stick to standard column names 'program_name'
            $sql = "SELECT 
                        p.program_name,
                        COUNT(pay.id) as payment_count,
                        COALESCE(SUM(pay.amount), 0) as total_amount
                    FROM programs p
                    LEFT JOIN bills b ON b.program_id = p.id
                    LEFT JOIN payments pay ON pay.bill_id = b.id AND pay.status = 'confirmed'
                    GROUP BY p.id, p.program_name
                    HAVING total_amount > 0
                    ORDER BY total_amount DESC
                    LIMIT 5";

            $stmt = $db->prepare($sql);
            $stmt->execute();
            $paymentsByProgram = $stmt->fetchAll(PDO::FETCH_ASSOC);

            $charts = [
                'payments_by_month' => $paymentsByMonth,
                'payments_by_program' => $paymentsByProgram
            ];

            ApiResponse::success($charts, 'Chart data retrieved successfully');

        } catch (PDOException $e) {
            // Log the actual error
            error_log("Dashboard charts error: " . $e->getMessage());

            // Return empty data so frontend doesn't break
            $charts = [
                'payments_by_month' => [],
                'payments_by_program' => [],
                'error' => $e->getMessage() // Send error to frontend for debugging
            ];

            ApiResponse::success($charts, 'Chart data retrieved (with errors)');
        }
    }

    /**
     * Get statistics for mahasiswa
     */
    private static function getMahasiswaStats($db, $userId)
    {
        try {
            // Total bills
            $sql = "SELECT COUNT(*) as total FROM bills WHERE user_id = ?";
            $stmt = $db->prepare($sql);
            $stmt->execute([$userId]);
            $totalBills = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Paid bills (bills that have at least one payment)
            $sql = "SELECT COUNT(DISTINCT b.id) as total 
                    FROM bills b
                    INNER JOIN payments p ON p.bill_id = b.id
                    WHERE b.user_id = ?";
            $stmt = $db->prepare($sql);
            $stmt->execute([$userId]);
            $paidBills = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Unpaid bills
            $unpaidBills = $totalBills - $paidBills;

            // Total amount paid
            $sql = "SELECT COALESCE(SUM(p.amount), 0) as total 
                    FROM payments p
                    JOIN bills b ON p.bill_id = b.id
                    WHERE b.user_id = ?";
            $stmt = $db->prepare($sql);
            $stmt->execute([$userId]);
            $totalPaid = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Total amount due
            $sql = "SELECT COALESCE(SUM(amount), 0) as total 
                    FROM bills 
                    WHERE user_id = ? AND status = 'pending'";
            $stmt = $db->prepare($sql);
            $stmt->execute([$userId]);
            $totalDue = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            return [
                'total_bills' => (int) $totalBills,
                'paid_bills' => (int) $paidBills,
                'unpaid_bills' => (int) $unpaidBills,
                'total_paid' => (float) $totalPaid,
                'total_due' => (float) $totalDue
            ];
        } catch (PDOException $e) {
            error_log("Mahasiswa stats error: " . $e->getMessage());
            return [
                'total_bills' => 0,
                'paid_bills' => 0,
                'unpaid_bills' => 0,
                'total_paid' => 0.0,
                'total_due' => 0.0
            ];
        }
    }

    /**
     * Get statistics for admin/staff
     */
    private static function getAdminStats($db)
    {
        try {
            // Total users
            $sql = "SELECT COUNT(*) as total FROM users";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $totalUsers = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Total mahasiswa
            $sql = "SELECT COUNT(*) as total FROM users WHERE role = 'mahasiswa'";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $totalMahasiswa = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Total programs
            $sql = "SELECT COUNT(*) as total FROM programs";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $totalPrograms = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Total bills
            $sql = "SELECT COUNT(*) as total FROM bills";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $totalBills = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Unpaid bills
            $sql = "SELECT COUNT(*) as total FROM bills WHERE status = 'pending'";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $unpaidBills = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Total payments
            $sql = "SELECT COUNT(*) as total FROM payments";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $totalPayments = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Total amount collected
            $sql = "SELECT COALESCE(SUM(amount), 0) as total FROM payments";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $totalCollected = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // Total amount due
            $sql = "SELECT COALESCE(SUM(amount), 0) as total FROM bills WHERE status = 'pending'";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $totalDue = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            // This month's payments
            $sql = "SELECT COALESCE(SUM(amount), 0) as total 
                    FROM payments 
                    WHERE MONTH(payment_date) = MONTH(NOW()) 
                    AND YEAR(payment_date) = YEAR(NOW())";
            $stmt = $db->prepare($sql);
            $stmt->execute();
            $thisMonthPayments = $stmt->fetch(PDO::FETCH_ASSOC)['total'];

            return [
                'total_users' => (int) $totalUsers,
                'total_mahasiswa' => (int) $totalMahasiswa,
                'total_programs' => (int) $totalPrograms,
                'total_bills' => (int) $totalBills,
                'unpaid_bills' => (int) $unpaidBills,
                'total_payments' => (int) $totalPayments,
                'total_collected' => (float) $totalCollected,
                'total_due' => (float) $totalDue,
                'this_month_payments' => (float) $thisMonthPayments
            ];
        } catch (PDOException $e) {
            error_log("Admin stats error: " . $e->getMessage());
            return [
                'total_users' => 0,
                'total_mahasiswa' => 0,
                'total_programs' => 0,
                'total_bills' => 0,
                'unpaid_bills' => 0,
                'total_payments' => 0,
                'total_collected' => 0.0,
                'total_due' => 0.0,
                'this_month_payments' => 0.0
            ];
        }
    }

    /**
     * Get dashboard widgets data (logs & overdue)
     * GET /api/dashboard/widgets
     */
    public static function widgets()
    {
        $user = AuthMiddleware::authenticate();
        $db = getDBConnection();

        try {
            // Activity Logs (Admin/Staff only)
            $logs = [];
            if ($user['role'] !== 'mahasiswa') {
                require_once __DIR__ . '/../../includes/helpers.php';
                $logs = getActivityLogs(10);
            }

            // Overdue Bills
            require_once __DIR__ . '/../../functions/bill_functions.php';
            $overdueBills = [];

            if ($user['role'] === 'mahasiswa') {
                // For student: their own overdue bills
                $sql = "SELECT b.*, p.program_name 
                        FROM bills b
                        JOIN programs p ON b.program_id = p.id
                        WHERE b.student_id = ? 
                        AND b.due_date < CURDATE() 
                        AND b.status != 'paid'
                        ORDER BY b.due_date ASC
                        LIMIT 5";
                $stmt = $db->prepare($sql);
                $stmt->execute([$user['user_id']]);
                $overdueBills = $stmt->fetchAll(PDO::FETCH_ASSOC);

            } else {
                // For admin/staff: all overdue bills
                $allOverdue = getOverdueBills();
                $overdueBills = array_slice($allOverdue, 0, 5);
            }

            ApiResponse::success([
                'activity_logs' => $logs,
                'overdue_bills' => $overdueBills
            ], 'Widget data retrieved successfully');

        } catch (PDOException $e) {
            error_log("Dashboard widgets error: " . $e->getMessage());
            ApiResponse::serverError('Failed to fetch dashboard widgets');
        }
    }
}