<?php
/**
 * Programs Controller
 * Handles CRUD operations for programs
 */

require_once __DIR__ . '/../classes/ApiResponse.php';
require_once __DIR__ . '/../classes/Router.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once __DIR__ . '/../../functions/program_functions.php';

class ProgramsController
{
    /**
     * Get all programs
     * GET /api/programs
     */
    public static function index()
    {
        AuthMiddleware::authenticate();

        $params = Router::getQueryParams();

        $page = isset($params['page']) ? (int) $params['page'] : 1;
        $perPage = isset($params['per_page']) ? (int) $params['per_page'] : 10;
        $search = isset($params['search']) ? $params['search'] : '';

        $programs = getPrograms($page, $perPage, $search);
        $total = countPrograms($search);

        ApiResponse::paginated($programs, $total, $page, $perPage, 'Programs retrieved successfully');
    }

    /**
     * Get single program by ID
     * GET /api/programs/{id}
     */
    public static function show($id)
    {
        AuthMiddleware::authenticate();

        $program = getProgramById($id);

        if (!$program) {
            ApiResponse::notFound('Program not found');
        }

        ApiResponse::success($program, 'Program retrieved successfully');
    }

    /**
     * Create new program
     * POST /api/programs
     */
    public static function store()
    {
        AuthMiddleware::adminOnly();

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validateProgramData($data);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Map frontend keys to database keys
        $dbData = [
            'program_code' => $data['code'],
            'program_name' => $data['name'],
            'description' => $data['description'] ?? '',
            'tuition_fee' => $data['tuition_fee'] ?? 0,
            'is_active' => $data['is_active'] ?? 1
        ];

        // Create program
        $programId = createProgram($dbData);

        if (!$programId) {
            ApiResponse::serverError('Failed to create program');
        }

        $program = getProgramById($programId);

        ApiResponse::success($program, 'Program created successfully', 201);
    }

    /**
     * Update program
     * PUT /api/programs/{id}
     */
    public static function update($id)
    {
        AuthMiddleware::adminOnly();

        $program = getProgramById($id);
        if (!$program) {
            ApiResponse::notFound('Program not found');
        }

        $data = Router::getRequestBody();

        // Validate input
        $errors = self::validateProgramData($data, true);

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Map frontend keys to database keys
        $dbData = [
            'program_code' => $data['code'] ?? $program['program_code'],
            'program_name' => $data['name'] ?? $program['program_name'],
            'description' => $data['description'] ?? $program['description'],
            'tuition_fee' => $data['tuition_fee'] ?? $program['tuition_fee'],
            'is_active' => $data['is_active'] ?? $program['is_active']
        ];

        $result = updateProgram($id, $dbData);

        if (!$result) {
            ApiResponse::serverError('Failed to update program');
        }

        $updatedProgram = getProgramById($id);

        ApiResponse::success($updatedProgram, 'Program updated successfully');
    }

    /**
     * Delete program
     * DELETE /api/programs/{id}
     */
    public static function destroy($id)
    {
        AuthMiddleware::adminOnly();

        $program = getProgramById($id);
        if (!$program) {
            ApiResponse::notFound('Program not found');
        }

        // Check for dependencies
        if (programHasUsers($id)) {
            ApiResponse::error('Tidak dapat menghapus program: Masih ada mahasiswa yang terdaftar di program ini.', 400);
        }

        $result = deleteProgram($id);

        if (!$result) {
            ApiResponse::serverError('Failed to delete program');
        }

        ApiResponse::success(null, 'Program deleted successfully', 204);
    }

    /**
     * Validate program data
     */
    private static function validateProgramData($data, $isUpdate = false)
    {
        $errors = [];

        if (!$isUpdate || isset($data['name'])) {
            if (empty($data['name'])) {
                $errors['name'] = 'Program name is required';
            }
        }

        if (!$isUpdate || isset($data['code'])) {
            if (empty($data['code'])) {
                $errors['code'] = 'Program code is required';
            }
        }

        return $errors;
    }
}
