<?php
/**
 * Authentication Controller
 * Handles user authentication and token management
 */

require_once __DIR__ . '/../classes/ApiResponse.php';
require_once __DIR__ . '/../classes/JWTHandler.php';
require_once __DIR__ . '/../classes/Router.php';
require_once __DIR__ . '/../middleware/AuthMiddleware.php';
require_once dirname(dirname(__DIR__)) . '/config/database.php';
require_once dirname(dirname(__DIR__)) . '/functions/user_functions.php';

class AuthController
{
    /**
     * Login user and generate JWT token
     * POST /api/login
     */
    public static function login()
    {
        $data = Router::getRequestBody();

        // Debug: log the received data
        error_log('Login data received: ' . print_r($data, true));

        // Validate input
        $errors = [];

        if (empty($data['username'])) {
            $errors['username'] = 'Username is required';
        }

        if (empty($data['password'])) {
            $errors['password'] = 'Password is required';
        }

        if (!empty($errors)) {
            ApiResponse::validationError($errors);
        }

        // Get user from database
        $user = getUserByUsername($data['username']);

        if (!$user) {
            ApiResponse::error('Invalid credentials', 401);
        }

        // Verify password
        if (!password_verify($data['password'], $user['password_hash'])) {
            ApiResponse::error('Invalid credentials', 401);
        }

        // Check if user is active
        if (!$user['is_active']) {
            ApiResponse::error('Account is not active', 403);
        }

        // Generate JWT token
        $payload = [
            'user_id' => $user['id'],
            'username' => $user['username'],
            'email' => $user['email'],
            'role' => $user['role'],
            'full_name' => $user['full_name']
        ];

        $token = JWTHandler::generateToken($payload);
        $refreshToken = JWTHandler::generateToken($payload, true);

        // Prepare response
        $response = [
            'token' => $token,
            'refresh_token' => $refreshToken,
            'token_type' => 'Bearer',
            'expires_in' => JWTHandler::getTokenExpiry(),
            'user' => [
                'id' => $user['id'],
                'username' => $user['username'],
                'email' => $user['email'],
                'full_name' => $user['full_name'],
                'role' => $user['role'],
                'nim' => $user['nim'] ?? null,
                'program_id' => $user['program_id'] ?? null
            ]
        ];

        ApiResponse::success($response, 'Login successful');
    }

    /**
     * Refresh JWT token
     * POST /api/refresh-token
     */
    public static function refreshToken()
    {
        $data = Router::getRequestBody();

        if (empty($data['refresh_token'])) {
            ApiResponse::error('Refresh token is required', 400);
        }

        $payload = JWTHandler::validateToken($data['refresh_token']);

        if (!$payload) {
            ApiResponse::error('Invalid or expired refresh token', 401);
        }

        // Generate new tokens
        $newPayload = [
            'user_id' => $payload['user_id'],
            'username' => $payload['username'],
            'email' => $payload['email'],
            'role' => $payload['role'],
            'full_name' => $payload['full_name']
        ];

        $token = JWTHandler::generateToken($newPayload);
        $refreshToken = JWTHandler::generateToken($newPayload, true);

        $response = [
            'token' => $token,
            'refresh_token' => $refreshToken,
            'token_type' => 'Bearer',
            'expires_in' => JWTHandler::getTokenExpiry()
        ];

        ApiResponse::success($response, 'Token refreshed successfully');
    }

    /**
     * Get current authenticated user
     * GET /api/me
     */
    public static function me()
    {
        $user = AuthMiddleware::authenticate();

        // Get full user data from database
        $userData = getUserById($user['user_id']);

        if (!$userData) {
            ApiResponse::notFound('User not found');
        }

        // Remove sensitive data
        unset($userData['password']);

        ApiResponse::success($userData, 'User data retrieved successfully');
    }

    /**
     * Logout user (client-side token removal)
     * POST /api/logout
     */
    public static function logout()
    {
        // JWT is stateless, so logout is handled on client-side
        // This endpoint is just for consistency
        ApiResponse::success(null, 'Logged out successfully');
    }
}
