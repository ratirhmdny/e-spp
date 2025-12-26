<?php
/**
 * Router
 * RESTful routing system for API endpoints
 */

class Router
{
    private $routes = [];
    private $middleware = [];

    /**
     * Add GET route
     * 
     * @param string $pattern URL pattern
     * @param callable $callback Route handler
     */
    public function get($pattern, $callback)
    {
        $this->addRoute('GET', $pattern, $callback);
    }

    /**
     * Add POST route
     * 
     * @param string $pattern URL pattern
     * @param callable $callback Route handler
     */
    public function post($pattern, $callback)
    {
        $this->addRoute('POST', $pattern, $callback);
    }

    /**
     * Add PUT route
     * 
     * @param string $pattern URL pattern
     * @param callable $callback Route handler
     */
    public function put($pattern, $callback)
    {
        $this->addRoute('PUT', $pattern, $callback);
    }

    /**
     * Add DELETE route
     * 
     * @param string $pattern URL pattern
     * @param callable $callback Route handler
     */
    public function delete($pattern, $callback)
    {
        $this->addRoute('DELETE', $pattern, $callback);
    }

    /**
     * Add route
     * 
     * @param string $method HTTP method
     * @param string $pattern URL pattern
     * @param callable $callback Route handler
     */
    private function addRoute($method, $pattern, $callback)
    {
        $this->routes[] = [
            'method' => $method,
            'pattern' => $pattern,
            'callback' => $callback
        ];
    }

    /**
     * Add middleware
     * 
     * @param callable $middleware Middleware function
     */
    public function addMiddleware($middleware)
    {
        $this->middleware[] = $middleware;
    }

    /**
     * Dispatch request to appropriate route
     */
    public function dispatch()
    {
        $method = $_SERVER['REQUEST_METHOD'];
        $uri = $_SERVER['REQUEST_URI'];

        // Remove query string
        if (false !== $pos = strpos($uri, '?')) {
            $uri = substr($uri, 0, $pos);
        }

        // Remove base path (if API is in subdirectory)
        $basePath = '/e-spp-app/server/api';
        if (strpos($uri, $basePath) === 0) {
            $uri = substr($uri, strlen($basePath));
        }

        $uri = '/' . trim($uri, '/');

        // Execute middleware
        foreach ($this->middleware as $middleware) {
            call_user_func($middleware);
        }

        // Find matching route
        foreach ($this->routes as $route) {
            if ($route['method'] !== $method) {
                continue;
            }

            $params = $this->matchRoute($route['pattern'], $uri);

            if ($params !== false) {
                call_user_func_array($route['callback'], $params);
                return;
            }
        }

        // No route found
        require_once __DIR__ . '/ApiResponse.php';
        ApiResponse::notFound('Endpoint not found');
    }

    /**
     * Match route pattern with URI
     * 
     * @param string $pattern Route pattern
     * @param string $uri Request URI
     * @return array|false Route parameters or false if no match
     */
    private function matchRoute($pattern, $uri)
    {
        // Convert pattern to regex
        $pattern = preg_replace('/\{([a-zA-Z0-9_]+)\}/', '([a-zA-Z0-9_-]+)', $pattern);
        $pattern = '#^' . $pattern . '$#';

        if (preg_match($pattern, $uri, $matches)) {
            array_shift($matches); // Remove full match
            return $matches;
        }

        return false;
    }

    /**
     * Get request body as JSON
     * 
     * @return array Request body
     */
    public static function getRequestBody()
    {
        $body = file_get_contents('php://input');
        return json_decode($body, true) ?? [];
    }

    /**
     * Get query parameters
     * 
     * @return array Query parameters
     */
    public static function getQueryParams()
    {
        return $_GET;
    }
}
