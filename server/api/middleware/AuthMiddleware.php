<?php
/**
 * Authentication Middleware
 * Validates JWT tokens and protects routes
 */

require_once __DIR__ . '/../classes/JWTHandler.php';
require_once __DIR__ . '/../classes/ApiResponse.php';

class AuthMiddleware
{
    /**
     * Verify JWT token and authenticate user
     * 
     * @return array User data from token
     */
    public static function authenticate()
    {
        $token = JWTHandler::getBearerToken();

        if (!$token) {
            ApiResponse::unauthorized('Token not provided');
        }

        $payload = JWTHandler::validateToken($token);

        if (!$payload) {
            ApiResponse::unauthorized('Invalid or expired token');
        }

        // Compatibility with legacy functions that use $_SESSION
        if (session_status() === PHP_SESSION_NONE) {
            session_start();
        }
        $_SESSION['user_id'] = $payload['user_id'];
        $_SESSION['role'] = $payload['role'];
        $_SESSION['user'] = $payload;

        return $payload;
    }

    /**
     * Check if user has required role
     * 
     * @param array $allowedRoles Allowed roles
     * @return array User data
     */
    public static function requireRole($allowedRoles = [])
    {
        $user = self::authenticate();

        if (!empty($allowedRoles) && !in_array($user['role'], $allowedRoles)) {
            ApiResponse::forbidden('Insufficient permissions');
        }

        return $user;
    }

    /**
     * Admin only middleware
     * 
     * @return array User data
     */
    public static function adminOnly()
    {
        return self::requireRole(['admin']);
    }

    /**
     * Admin or Staff middleware
     * 
     * @return array User data
     */
    public static function staffOnly()
    {
        return self::requireRole(['admin', 'staff']);
    }
}
