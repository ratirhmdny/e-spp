<?php
/**
 * Reports Controller
 * Handles report generation
 */

require_once __DIR__ . '/../classes/ApiResponse.php';
require_once __DIR__ . '/../classes/Router.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../config/database.php';

class ReportsController
{
    /**
     * Get payments report
     * GET /api/reports/payments
     */
    public static function payments()
    {
        // Require admin or staff
        AuthMiddleware::staffOnly();

        $params = Router::getQueryParams();

        $program_id = isset($params['program_id']) ? $params['program_id'] : '';
        $status = isset($params['status']) ? $params['status'] : '';
        $date_start = isset($params['date_start']) ? $params['date_start'] : '';
        $date_end = isset($params['date_end']) ? $params['date_end'] : '';

        $db = getDBConnection();

        try {
            $query = "
                SELECT p.id, p.payment_number, u.full_name, u.nim, pr.program_name, 
                       b.bill_number, b.amount AS bill_amount, p.amount as payment_amount,
                       p.status, p.payment_date, p.payment_method
                FROM payments p
                JOIN users u ON p.student_id = u.id
                JOIN bills b ON p.bill_id = b.id
                LEFT JOIN programs pr ON b.program_id = pr.id
                WHERE 1=1
            ";

            $sqlParams = [];

            if (!empty($program_id)) {
                $query .= " AND pr.id = :program_id";
                $sqlParams[':program_id'] = $program_id;
            }

            if (!empty($status)) {
                $query .= " AND p.status = :status";
                $sqlParams[':status'] = $status;
            }

            if (!empty($date_start) && !empty($date_end)) {
                $query .= " AND DATE(p.payment_date) BETWEEN :date_start AND :date_end";
                $sqlParams[':date_start'] = $date_start;
                $sqlParams[':date_end'] = $date_end;
            }

            $query .= " ORDER BY p.payment_date DESC";

            $stmt = $db->prepare($query);
            $stmt->execute($sqlParams);
            $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Calculate summaries
            $summary = [
                'total_amount' => 0,
                'total_count' => count($payments),
                'confirmed_count' => 0,
                'pending_count' => 0,
                'rejected_count' => 0
            ];

            foreach ($payments as $p) {
                $summary['total_amount'] += $p['payment_amount'];
                if (isset($summary[$p['status'] . '_count'])) {
                    $summary[$p['status'] . '_count']++;
                }
            }

            ApiResponse::success([
                'payments' => $payments,
                'summary' => $summary
            ], 'Payments report retrieved successfully');

        } catch (PDOException $e) {
            error_log("Report error: " . $e->getMessage());
            ApiResponse::serverError('Failed to generate report');
        }
    }

    /**
     * Get students report
     * GET /api/reports/students
     */
    public static function students()
    {
        AuthMiddleware::staffOnly();

        $params = Router::getQueryParams();

        $program_id = isset($params['program_id']) ? $params['program_id'] : '';
        $status = isset($params['status']) ? $params['status'] : '';

        $db = getDBConnection();

        try {
            $query = "
                SELECT u.id, u.full_name, u.nim, u.email, u.phone, u.is_active, p.program_name,
                       COUNT(b.id) as total_bills,
                       SUM(CASE WHEN b.status = 'paid' THEN 1 ELSE 0 END) as paid_bills
                FROM users u
                LEFT JOIN programs p ON u.program_id = p.id
                LEFT JOIN bills b ON u.id = b.student_id
                WHERE u.role = 'mahasiswa'
            ";

            $sqlParams = [];

            if (!empty($program_id)) {
                $query .= " AND p.id = :program_id";
                $sqlParams[':program_id'] = $program_id;
            }

            if ($status !== '') {
                if ($status === 'active') {
                    $query .= " AND u.is_active = 1";
                } elseif ($status === 'inactive') {
                    $query .= " AND u.is_active = 0";
                }
            }

            $query .= " GROUP BY u.id, u.full_name, u.nim, u.email, u.phone, u.is_active, p.program_name";
            $query .= " ORDER BY u.full_name ASC";

            $stmt = $db->prepare($query);
            $stmt->execute($sqlParams);
            $students = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Calculate summaries
            $summary = [
                'total_students' => count($students),
                'active_count' => 0,
                'inactive_count' => 0,
                'program_distribution' => []
            ];

            foreach ($students as $s) {
                if ($s['is_active']) {
                    $summary['active_count']++;
                } else {
                    $summary['inactive_count']++;
                }

                $prog = $s['program_name'] ?? 'Unknown';
                if (!isset($summary['program_distribution'][$prog])) {
                    $summary['program_distribution'][$prog] = 0;
                }
                $summary['program_distribution'][$prog]++;
            }

            ApiResponse::success([
                'students' => $students,
                'summary' => $summary
            ], 'Students report retrieved successfully');

        } catch (PDOException $e) {
            error_log("Student Report error: " . $e->getMessage());
            ApiResponse::serverError('Failed to generate student report');
        }
    }
}
