/**
 * Authentication Utilities
 * Helper functions for authentication
 */

const Auth = {
    /**
     * Check if user is logged in
     */
    isLoggedIn() {
        return ApiClient.isAuthenticated();
    },

    /**
     * Get current user
     */
    getCurrentUser() {
        return ApiClient.getCurrentUser();
    },

    /**
     * Check if user has specific role
     */
    hasRole(role) {
        const user = this.getCurrentUser();
        return user && user.role === role;
    },

    /**
     * Check if user is admin
     */
    isAdmin() {
        return this.hasRole('admin');
    },

    /**
     * Check if user is staff
     */
    isStaff() {
        return this.hasRole('staff');
    },

    /**
     * Check if user is mahasiswa
     */
    isMahasiswa() {
        return this.hasRole('mahasiswa');
    },

    /**
     * Require authentication
     * Redirect to login if not authenticated
     */
    requireAuth() {
        if (!this.isLoggedIn()) {
            window.location.href = '/e-spp-app/clients/pages/login.html';
            return false;
        }
        return true;
    },

    /**
     * Require specific role
     * Redirect to unauthorized if user doesn't have role
     */
    requireRole(allowedRoles) {
        if (!this.requireAuth()) {
            return false;
        }

        const user = this.getCurrentUser();
        if (!allowedRoles.includes(user.role)) {
            window.location.href = '/e-spp-app/clients/pages/unauthorized.html';
            return false;
        }

        return true;
    },

    /**
     * Login user
     */
    async login(username, password) {
        try {
            const response = await ApiClient.post('/login', {
                username,
                password
            });

            if (response.success) {
                // Store tokens and user data
                ApiClient.setTokens(response.data.token, response.data.refresh_token);
                ApiClient.setCurrentUser(response.data.user);

                return {
                    success: true,
                    user: response.data.user
                };
            }

            return {
                success: false,
                message: response.message
            };
        } catch (error) {
            return {
                success: false,
                message: error.message
            };
        }
    },

    /**
     * Logout user
     */
    async logout() {
        try {
            await ApiClient.post('/logout');
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            ApiClient.logout();
            window.location.href = '/e-spp-app/clients/pages/login.html';
        }
    },

    /**
     * Update user profile in localStorage
     */
    async updateCurrentUser() {
        try {
            const response = await ApiClient.get('/me');
            if (response.success) {
                ApiClient.setCurrentUser(response.data);
                return response.data;
            }
        } catch (error) {
            console.error('Failed to update user data:', error);
        }
        return null;
    }
};

// Export for use in other files
window.Auth = Auth;
