<?php
/**
 * JWT Handler
 * Handles JWT token generation, validation, and verification
 */

class JWTHandler
{
    private static $secretKey = 'e-spp-secret-key-2025'; // Change this in production
    private static $algorithm = 'HS256';
    private static $tokenExpiry = 3600; // 1 hour
    private static $refreshExpiry = 86400; // 24 hours

    /**
     * Generate JWT token
     * 
     * @param array $payload Token payload
     * @param bool $isRefreshToken Whether this is a refresh token
     * @return string JWT token
     */
    public static function generateToken($payload, $isRefreshToken = false)
    {
        $expiry = $isRefreshToken ? self::$refreshExpiry : self::$tokenExpiry;

        $header = [
            'typ' => 'JWT',
            'alg' => self::$algorithm
        ];

        $payload['iat'] = time();
        $payload['exp'] = time() + $expiry;

        $base64UrlHeader = self::base64UrlEncode(json_encode($header));
        $base64UrlPayload = self::base64UrlEncode(json_encode($payload));

        $signature = hash_hmac(
            'sha256',
            $base64UrlHeader . '.' . $base64UrlPayload,
            self::$secretKey,
            true
        );

        $base64UrlSignature = self::base64UrlEncode($signature);

        return $base64UrlHeader . '.' . $base64UrlPayload . '.' . $base64UrlSignature;
    }

    /**
     * Validate and decode JWT token
     * 
     * @param string $token JWT token
     * @return array|false Decoded payload or false on failure
     */
    public static function validateToken($token)
    {
        if (empty($token)) {
            return false;
        }

        $parts = explode('.', $token);

        if (count($parts) !== 3) {
            return false;
        }

        list($base64UrlHeader, $base64UrlPayload, $base64UrlSignature) = $parts;

        // Verify signature
        $signature = hash_hmac(
            'sha256',
            $base64UrlHeader . '.' . $base64UrlPayload,
            self::$secretKey,
            true
        );

        $expectedSignature = self::base64UrlEncode($signature);

        if ($base64UrlSignature !== $expectedSignature) {
            return false;
        }

        // Decode payload
        $payload = json_decode(self::base64UrlDecode($base64UrlPayload), true);

        if (!$payload) {
            return false;
        }

        // Check expiration
        if (isset($payload['exp']) && $payload['exp'] < time()) {
            return false;
        }

        return $payload;
    }

    /**
     * Extract token from Authorization header
     * 
     * @return string|null Token or null if not found
     */
    public static function getBearerToken()
    {
        $headers = self::getAuthorizationHeader();

        if (!empty($headers)) {
            if (preg_match('/Bearer\s+(.*)$/i', $headers, $matches)) {
                return $matches[1];
            }
        }

        return null;
    }

    /**
     * Get Authorization header
     * 
     * @return string|null Authorization header value
     */
    private static function getAuthorizationHeader()
    {
        $headers = null;

        if (isset($_SERVER['Authorization'])) {
            $headers = trim($_SERVER['Authorization']);
        } elseif (isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $headers = trim($_SERVER['HTTP_AUTHORIZATION']);
        } elseif (function_exists('apache_request_headers')) {
            $requestHeaders = apache_request_headers();
            $requestHeaders = array_combine(
                array_map('ucwords', array_keys($requestHeaders)),
                array_values($requestHeaders)
            );

            if (isset($requestHeaders['Authorization'])) {
                $headers = trim($requestHeaders['Authorization']);
            }
        }

        return $headers;
    }

    /**
     * Base64 URL encode
     * 
     * @param string $data Data to encode
     * @return string Encoded data
     */
    private static function base64UrlEncode($data)
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    /**
     * Base64 URL decode
     * 
     * @param string $data Data to decode
     * @return string Decoded data
     */
    private static function base64UrlDecode($data)
    {
        return base64_decode(strtr($data, '-_', '+/'));
    }

    /**
     * Get token expiry time
     * 
     * @return int Token expiry in seconds
     */
    public static function getTokenExpiry()
    {
        return self::$tokenExpiry;
    }

    /**
     * Get refresh token expiry time
     * 
     * @return int Refresh token expiry in seconds
     */
    public static function getRefreshExpiry()
    {
        return self::$refreshExpiry;
    }
}
