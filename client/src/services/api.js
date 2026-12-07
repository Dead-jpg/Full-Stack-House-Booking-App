/**
 * Wayfound API Client Layer
 * Full integration with the Express & Mongoose Backend API
 */
// Determine API base URL:
// 1. If VITE_API_URL is provided in environment, use it.
// 2. In production (import.meta.env.PROD), default to the live Render deployment:
//    https://full-stack-house-booking-app.onrender.com/api
// 3. In development (import.meta.env.DEV), default to local server: http://localhost:5000/api
const getApiBaseUrl = () => {
    const envUrl = import.meta.env?.VITE_API_URL?.trim();
    const rawUrl = envUrl
        ? envUrl
        : import.meta.env?.PROD
            ? 'https://full-stack-house-booking-app.onrender.com/api'
            : 'http://localhost:5000/api';
    // Normalize: strip trailing slashes
    const cleaned = rawUrl.replace(/\/+$/, '');
    return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
};
export const API_BASE_URL = getApiBaseUrl();
// ==========================================
// Base HTTP Request Helper
// ==========================================
export async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem('wayfound_token');
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers,
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    let res;
    try {
        res = await fetch(url, {
            ...options,
            headers,
            credentials: 'omit', // Standard bearer token auth
        });
    }
    catch (netErr) {
        throw new Error(`Unable to connect to the backend server (${API_BASE_URL}). Please verify your network connection and server status.`);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const errorMsg = data?.message || data?.error || `Request failed with status ${res.status}`;
        throw new Error(errorMsg);
    }
    return data;
}
// ==========================================
// 1. Authentication API
// ==========================================
export const authApi = {
    async register(body) {
        const res = await apiRequest('/auth/register', {
            method: 'POST',
            body: JSON.stringify(body),
        });
        if (res.token) {
            localStorage.setItem('wayfound_token', res.token);
        }
        const user = res.user || res.data;
        return { ...res, user, data: user };
    },
    async login(body) {
        const res = await apiRequest('/auth/login', {
            method: 'POST',
            body: JSON.stringify(body),
        });
        if (res.token) {
            localStorage.setItem('wayfound_token', res.token);
        }
        const user = res.user || res.data;
        return { ...res, user, data: user };
    },
    async logout() {
        try {
            await apiRequest('/auth/logout', { method: 'POST' });
        }
        catch {
            // Ignore network errors during logout
        }
        finally {
            localStorage.removeItem('wayfound_token');
        }
    },
    async getMe() {
        const res = await apiRequest('/auth/me');
        const user = res.user || res.data;
        return { ...res, user, data: user };
    },
    async updateProfile(updates) {
        const res = await apiRequest('/auth/profile', {
            method: 'PATCH',
            body: JSON.stringify(updates),
        });
        const user = res.user || res.data;
        return { ...res, user, data: user };
    },
    async deleteAccount() {
        const res = await apiRequest('/auth/account', {
            method: 'DELETE',
        });
        localStorage.removeItem('wayfound_token');
        return res;
    },
    async getWishlist() {
        return apiRequest('/auth/wishlist');
    },
    async toggleWishlist(listingId) {
        return apiRequest(`/auth/wishlist/${listingId}`, {
            method: 'POST',
        });
    },
};
// ==========================================
// 2. Listings / Stays API
// ==========================================
export const listingsApi = {
    async getListings(params) {
        const query = new URLSearchParams();
        if (params) {
            if (params.city)
                query.set('city', params.city);
            if (params.state)
                query.set('state', params.state);
            if (params.category && params.category !== 'All')
                query.set('category', params.category);
            if (params.vibe)
                query.set('vibe', params.vibe);
            if (params.priceMin !== undefined)
                query.set('priceMin', params.priceMin.toString());
            if (params.priceMax !== undefined)
                query.set('priceMax', params.priceMax.toString());
            if (params.guests)
                query.set('guests', params.guests.toString());
            if (params.bedrooms)
                query.set('bedrooms', params.bedrooms.toString());
            if (params.bathrooms)
                query.set('bathrooms', params.bathrooms.toString());
            if (params.search)
                query.set('search', params.search);
            if (params.limit)
                query.set('limit', params.limit.toString());
            if (params.page)
                query.set('page', params.page.toString());
            if (params.sort)
                query.set('sort', params.sort);
            if (params.amenities && params.amenities.length > 0) {
                query.set('amenities', params.amenities.join(','));
            }
        }
        const qStr = query.toString();
        return apiRequest(`/listings${qStr ? `?${qStr}` : ''}`);
    },
    async getListingById(id) {
        return apiRequest(`/listings/${id}`);
    },
    async getFeatured() {
        return apiRequest('/listings/featured');
    },
    async getNearby(lat, lng, maxDistanceKm = 100) {
        return apiRequest(`/listings/nearby?lat=${lat}&lng=${lng}&maxDistance=${maxDistanceKm}`);
    },
    async createListing(payload) {
        return apiRequest('/listings', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },
    async getMyListings() {
        return apiRequest('/listings/my-listings');
    },
    async updateListing(id, payload) {
        return apiRequest(`/listings/${id}`, {
            method: 'PUT',
            body: JSON.stringify(payload),
        });
    },
};

// 3. Hosts API
export const hostsApi = {
    async getHostById(id) {
        return apiRequest(`/hosts/${id}`);
    },
    async getHostListings(hostId) {
        return apiRequest(`/hosts/${hostId}/listings`);
    },
};
// 4. Bookings API
export const bookingsApi = {
    async createBooking(data) {
        return apiRequest('/bookings', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
    async getMyBookings() {
        return apiRequest('/bookings');
    },
    async getBookedDates(listingId) {
        return apiRequest(`/bookings/listing/${listingId}/booked-dates`);
    },
    async getBookingById(id) {
        return apiRequest(`/bookings/${id}`);
    },
    async cancelBooking(id, reason = 'Cancelled by guest') {
        return apiRequest(`/bookings/${id}/cancel`, {
            method: 'PATCH',
            body: JSON.stringify({ reason }),
        });
    },
};
// 5. Reviews API
export const reviewsApi = {
    async getReviewsByListing(listingId) {
        return apiRequest(`/reviews/listing/${listingId}`);
    },
    async createReview(data) {
        return apiRequest('/reviews', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
};
// 6. Experiences API
export const experiencesApi = {
    async getExperiences(category) {
        const qStr = category && category !== 'All' ? `?category=${category}` : '';
        return apiRequest(`/experiences${qStr}`);
    },
    async getExperienceById(id) {
        return apiRequest(`/experiences/${id}`);
    },
};
// 7. Services API
export const servicesApi = {
    async getServices(category) {
        const qStr = category && category !== 'All' ? `?category=${category}` : '';
        return apiRequest(`/services${qStr}`);
    },
    async getServiceById(id) {
        return apiRequest(`/services/${id}`);
    },
    async submitEnquiry(data) {
        return apiRequest('/services/enquiry', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
};
// 8. Payments API
export const paymentsApi = {
    async getKey() {
        return apiRequest('/payments/key');
    },
    async createOrder(payload) {
        return apiRequest('/payments/create-order', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },
    async verifyPayment(data) {
        return apiRequest('/payments/verify', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
};
// ==========================================
// 9. Admin Portal API
// ==========================================
export const adminApi = {
    async getDashboard(range = '30D') {
        return apiRequest(`/admin/dashboard?range=${range}`);
    },
    async getBookings(params) {
        const q = new URLSearchParams();
        if (params) {
            if (params.search)
                q.set('search', params.search);
            if (params.status)
                q.set('status', params.status);
            if (params.paymentStatus)
                q.set('paymentStatus', params.paymentStatus);
            if (params.page)
                q.set('page', params.page.toString());
            if (params.limit)
                q.set('limit', params.limit.toString());
            if (params.sort)
                q.set('sort', params.sort);
        }
        const qStr = q.toString();
        return apiRequest(`/admin/bookings${qStr ? `?${qStr}` : ''}`);
    },
    async updateBookingStatus(id, updates) {
        return apiRequest(`/admin/bookings/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify(updates),
        });
    },
    async deleteBooking(id) {
        return apiRequest(`/admin/bookings/${id}`, {
            method: 'DELETE',
        });
    },
    async getProperties(params) {
        const q = new URLSearchParams();
        if (params) {
            if (params.search)
                q.set('search', params.search);
            if (params.category)
                q.set('category', params.category);
            if (params.city)
                q.set('city', params.city);
            if (params.page)
                q.set('page', params.page.toString());
            if (params.limit)
                q.set('limit', params.limit.toString());
            if (params.sort)
                q.set('sort', params.sort);
        }
        const qStr = q.toString();
        return apiRequest(`/admin/properties${qStr ? `?${qStr}` : ''}`);
    },
    async updatePropertyStatus(id, updates) {
        return apiRequest(`/admin/properties/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify(updates),
        });
    },
    async deleteProperty(id) {
        return apiRequest(`/admin/properties/${id}`, {
            method: 'DELETE',
        });
    },
    async getUsers(params) {
        const q = new URLSearchParams();
        if (params) {
            if (params.search)
                q.set('search', params.search);
            if (params.role)
                q.set('role', params.role);
            if (params.status)
                q.set('status', params.status);
            if (params.page)
                q.set('page', params.page.toString());
            if (params.limit)
                q.set('limit', params.limit.toString());
            if (params.sort)
                q.set('sort', params.sort);
        }
        const qStr = q.toString();
        return apiRequest(`/admin/users${qStr ? `?${qStr}` : ''}`);
    },
    async updateUserRole(id, role) {
        return apiRequest(`/admin/users/${id}/role`, {
            method: 'PATCH',
            body: JSON.stringify({ role }),
        });
    },
    async updateUserStatus(id, status) {
        return apiRequest(`/admin/users/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
    },
    async deleteUser(id) {
        return apiRequest(`/admin/users/${id}`, {
            method: 'DELETE',
        });
    },
    async getReviews(params) {
        const q = new URLSearchParams();
        if (params) {
            if (params.search)
                q.set('search', params.search);
            if (params.status)
                q.set('status', params.status);
            if (params.page)
                q.set('page', params.page.toString());
            if (params.limit)
                q.set('limit', params.limit.toString());
        }
        const qStr = q.toString();
        return apiRequest(`/admin/reviews${qStr ? `?${qStr}` : ''}`);
    },
    async updateReviewStatus(id, updates) {
        return apiRequest(`/admin/reviews/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify(updates),
        });
    },
    async deleteReview(id) {
        return apiRequest(`/admin/reviews/${id}`, {
            method: 'DELETE',
        });
    },
    async exportReport(type) {
        const token = localStorage.getItem('wayfound_token');
        const headers = {};
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        const res = await fetch(`${API_BASE_URL}/admin/export/${type}`, { headers });
        if (!res.ok)
            throw new Error('Failed to export CSV report');
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `wayfound_${type}_audit.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    },
};
export const messagesApi = {
    async getConversations() {
        return apiRequest('/messages/conversations');
    },
    async getOrCreateConversation(payload) {
        return apiRequest('/messages/conversations', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },
    async getMessages(conversationId) {
        return apiRequest(`/messages/conversations/${conversationId}/messages`);
    },
    async sendMessage(conversationId, payload) {
        return apiRequest(`/messages/conversations/${conversationId}/messages`, {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },
    async getUnreadCount() {
        return apiRequest('/messages/unread-count');
    },
};
