<?php
/**
 * API Entry Point
 * Central router for all API requests
 */

// Error handling
error_reporting(E_ALL);
ini_set('display_errors', 1);

// CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Content-Type: application/json; charset=utf-8');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Load dependencies
require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/classes/Router.php';
require_once __DIR__ . '/classes/ApiResponse.php';
require_once __DIR__ . '/classes/JWTHandler.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';

// Load controllers
require_once __DIR__ . '/controllers/AuthController.php';
require_once __DIR__ . '/controllers/UsersController.php';
require_once __DIR__ . '/controllers/ProgramsController.php';
require_once __DIR__ . '/controllers/BillsController.php';
require_once __DIR__ . '/controllers/PaymentsController.php';
require_once __DIR__ . '/controllers/DashboardController.php';

// Create router instance
$router = new Router();

// Error handler
set_exception_handler(function ($e) {
    error_log($e->getMessage());
    ApiResponse::serverError('An error occurred: ' . $e->getMessage());
});

// ============================================
// Authentication Routes
// ============================================
$router->post('/login', ['AuthController', 'login']);
$router->post('/logout', ['AuthController', 'logout']);
$router->post('/refresh-token', ['AuthController', 'refreshToken']);
$router->get('/me', ['AuthController', 'me']);

// ============================================
// Users Routes
// ============================================
$router->get('/users', ['UsersController', 'index']);
$router->get('/users/{id}', ['UsersController', 'show']);
$router->post('/users', ['UsersController', 'store']);
$router->put('/users/{id}', ['UsersController', 'update']);
$router->delete('/users/{id}', ['UsersController', 'destroy']);

// ============================================
// Programs Routes
// ============================================
$router->get('/programs', ['ProgramsController', 'index']);
$router->get('/programs/{id}', ['ProgramsController', 'show']);
$router->post('/programs', ['ProgramsController', 'store']);
$router->put('/programs/{id}', ['ProgramsController', 'update']);
$router->delete('/programs/{id}', ['ProgramsController', 'destroy']);

// ============================================
// Bills Routes
// ============================================
$router->get('/bills', ['BillsController', 'index']);
$router->get('/bills/{id}', ['BillsController', 'show']);
$router->post('/bills', ['BillsController', 'store']);
$router->put('/bills/{id}', ['BillsController', 'update']);
$router->delete('/bills/{id}', ['BillsController', 'destroy']);

// ============================================
// Payments Routes
// ============================================
$router->get('/payments', ['PaymentsController', 'index']);
$router->get('/payments/{id}', ['PaymentsController', 'show']);
$router->post('/payments', ['PaymentsController', 'store']);
$router->put('/payments/{id}', ['PaymentsController', 'update']);
$router->delete('/payments/{id}', ['PaymentsController', 'destroy']);

// ============================================
// Dashboard Routes
// ============================================
$router->get('/dashboard/stats', ['DashboardController', 'stats']);
$router->get('/dashboard/charts', ['DashboardController', 'charts']);
$router->get('/dashboard/widgets', ['DashboardController', 'widgets']);

// ============================================
// Reports Routes
// ============================================
require_once __DIR__ . '/controllers/ReportsController.php';
$router->get('/reports/payments', ['ReportsController', 'payments']);
$router->get('/reports/students', ['ReportsController', 'students']);

// ============================================
// Dispatch request
// ============================================
$router->dispatch();
