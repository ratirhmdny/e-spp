/**
 * API Client
 * Centralized API communication utility
 */

const API_BASE_URL = 'http://localhost/e-spp-app/server/api';

class ApiClient {
    /**
     * Make API request
     * @param {string} endpoint - API endpoint
     * @param {object} options - Request options
     * @returns {Promise} Response data
     */
    static async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;

        // Default headers
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        // Add authorization token if available
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        // Prepare request options
        const requestOptions = {
            ...options,
            headers
        };

        // If body exists and is an object, stringify it
        if (requestOptions.body && typeof requestOptions.body === 'object') {
            requestOptions.body = JSON.stringify(requestOptions.body);
        }

        try {
            const response = await fetch(url, requestOptions);

            // Handle 204 No Content
            if (response.status === 204) {
                return { success: true };
            }

            const data = await response.json();

            // Handle token expiration
            if (response.status === 401 && data.message.includes('expired')) {
                const refreshed = await this.refreshToken();
                if (refreshed) {
                    // Retry the request with new token
                    return this.request(endpoint, options);
                } else {
                    // Redirect to login
                    this.logout();
                    window.location.href = '/e-spp-app/clients/pages/login.html';
                    throw new Error('Session expired. Please login again.');
                }
            }

            // Check if request was successful
            if (!response.ok) {
                throw new Error(data.message || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    }

    /**
     * GET request
     */
    static async get(endpoint, params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = queryString ? `${endpoint}?${queryString}` : endpoint;

        return this.request(url, {
            method: 'GET'
        });
    }

    /**
     * POST request
     */
    static async post(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: data
        });
    }

    /**
     * PUT request
     */
    static async put(endpoint, data = {}) {
        return this.request(endpoint, {
            method: 'PUT',
            body: data
        });
    }

    /**
     * DELETE request
     */
    static async delete(endpoint) {
        return this.request(endpoint, {
            method: 'DELETE'
        });
    }

    /**
     * Get stored token
     */
    static getToken() {
        return localStorage.getItem('auth_token');
    }

    /**
     * Get refresh token
     */
    static getRefreshToken() {
        return localStorage.getItem('refresh_token');
    }

    /**
     * Store tokens
     */
    static setTokens(token, refreshToken) {
        localStorage.setItem('auth_token', token);
        localStorage.setItem('refresh_token', refreshToken);
    }

    /**
     * Get current user data
     */
    static getCurrentUser() {
        const userJson = localStorage.getItem('current_user');
        return userJson ? JSON.parse(userJson) : null;
    }

    /**
     * Store current user data
     */
    static setCurrentUser(user) {
        localStorage.setItem('current_user', JSON.stringify(user));
    }

    /**
     * Refresh authentication token
     */
    static async refreshToken() {
        const refreshToken = this.getRefreshToken();

        if (!refreshToken) {
            return false;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/refresh-token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ refresh_token: refreshToken })
            });

            const data = await response.json();

            if (data.success) {
                this.setTokens(data.data.token, data.data.refresh_token);
                return true;
            }

            return false;
        } catch (error) {
            console.error('Token refresh error:', error);
            return false;
        }
    }

    /**
     * Check if user is authenticated
     */
    static isAuthenticated() {
        return !!this.getToken();
    }

    /**
     * Logout user
     */
    static logout() {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('current_user');
    }
}

// Export for use in other files
window.ApiClient = ApiClient;
