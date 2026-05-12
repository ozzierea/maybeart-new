/**
 * API Service for Admin Panel
 * Handles all HTTP requests to the backend
 */

const API_URL = import.meta.env.VITE_API_URL 

/**
 * Get stored auth token
 */
const getToken = () => {
  const auth = localStorage.getItem('mba_admin_auth')
  if (auth) {
    try {
      const data = JSON.parse(auth)
      return data.token
    } catch {
      return null
    }
  }
  return null
}

/**
 * Make API request
 */
const request = async (endpoint, options = {}) => {
  const token = getToken()

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  }

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body)
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, config)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong')
    }

    return data
  } catch (error) {
    throw error
  }
}

/**
 * API Methods
 */
export const api = {
  // ============================
  // AUTH
  // ============================
  auth: {
    login: (email, password) =>
      request('/admin/auth/login', {
        method: 'POST',
        body: { email, password },
      }),

    logout: () =>
      request('/admin/auth/logout', {
        method: 'POST',
      }),

    getMe: () => request('/admin/auth/me'),

    updateProfile: (data) =>
      request('/admin/auth/profile', {
        method: 'PUT',
        body: data,
      }),

    changePassword: (newPassword) =>
      request('/admin/auth/password', {
        method: 'PUT',
        body: { newPassword },
      }),
  },

  // ============================
  // DASHBOARD
  // ============================
  dashboard: {
    getStats: () => request('/admin/dashboard'),
    getRecent: () => request('/admin/dashboard/recent'),
    getCharts: (period = 30) => request(`/admin/dashboard/charts?period=${period}`),
  },

  // ============================
  // USERS
  // ============================
  users: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/users?${query}`)
    },
    getById: (id) => request(`/admin/users/${id}`),
    toggleBan: (id, reason) =>
      request(`/admin/users/${id}/ban`, {
        method: 'PATCH',
        body: { reason },
      }),
    toggleVerify: (id) =>
      request(`/admin/users/${id}/verify`, {
        method: 'PATCH',
      }),
    changeRole: (id, role) =>
      request(`/admin/users/${id}/role`, {
        method: 'PATCH',
        body: { role },
      }),
    delete: (id) =>
      request(`/admin/users/${id}`, {
        method: 'DELETE',
      }),
    getNFTs: (id, params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/users/${id}/nfts?${query}`)
    },
    getOrders: (id, params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/users/${id}/orders?${query}`)
    },
  },

  // ============================
  // NFTs
  // ============================
  nfts: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/nfts?${query}`)
    },
    getById: (id) => request(`/admin/nfts/${id}`),
    toggleActive: (id, reason) =>
      request(`/admin/nfts/${id}/active`, {
        method: 'PATCH',
        body: { reason },
      }),
    toggleFeatured: (id) =>
      request(`/admin/nfts/${id}/feature`, {
        method: 'PATCH',
      }),
    delete: (id) =>
      request(`/admin/nfts/${id}`, {
        method: 'DELETE',
      }),
    getCategoryStats: () => request('/admin/nfts/stats/categories'),
    updateNote: (id, note) =>
      request(`/admin/nfts/${id}/note`, {
        method: 'PUT',
        body: { note },
      }),
  },

  // ============================
  // AUCTIONS
  // ============================
  auctions: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/auctions?${query}`)
    },
    getById: (id) => request(`/admin/auctions/${id}`),
    cancel: (id, reason) =>
      request(`/admin/auctions/${id}/cancel`, {
        method: 'PATCH',
        body: { reason },
      }),
    forceEnd: (id) =>
      request(`/admin/auctions/${id}/end`, {
        method: 'PATCH',
      }),
    getStats: () => request('/admin/auctions/stats/overview'),
  },

  // ============================
  // ORDERS
  // ============================
  orders: {
    getAll: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/orders?${query}`)
    },
    getById: (id) => request(`/admin/orders/${id}`),
    updateStatus: (id, status, adminNotes) =>
      request(`/admin/orders/${id}/status`, {
        method: 'PATCH',
        body: { status, adminNotes },
      }),
    // Disputes
    getAllDisputes: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/orders/disputes/all?${query}`)
    },
    resolveDispute: (id, data) =>
      request(`/admin/orders/disputes/${id}/resolve`, {
        method: 'PATCH',
        body: data,
      }),
  },

  // ============================
  // GRANTS
  // ============================
  grants: {
    // Rounds
    getAllRounds: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/grants/rounds?${query}`)
    },
    createRound: (data) =>
      request('/admin/grants/rounds', {
        method: 'POST',
        body: data,
      }),
    updateRound: (id, data) =>
      request(`/admin/grants/rounds/${id}`, {
        method: 'PUT',
        body: data,
      }),
    deleteRound: (id) =>
      request(`/admin/grants/rounds/${id}`, {
        method: 'DELETE',
      }),
    closeRound: (id) =>
      request(`/admin/grants/rounds/${id}/close`, {
        method: 'PATCH',
      }),
    // Applications
    getAllApplications: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/grants/applications?${query}`)
    },
    createApplication: (data) =>
      request('/admin/grants/applications', {
        method: 'POST',
        body: data,
      }),
    getApplicationById: (id) => request(`/admin/grants/applications/${id}`),
    updateApplicationStatus: (id, status, rejectReason) =>
      request(`/admin/grants/applications/${id}/status`, {
        method: 'PATCH',
        body: { status, rejectReason },
      }),
  },

  // ============================
  // TOKENS
  // ============================
  tokens: {
    getStats: () => request('/admin/tokens/stats'),
    getAllPurchases: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/tokens/purchases?${query}`)
    },
    getPurchaseById: (id) => request(`/admin/tokens/purchases/${id}`),
    updatePurchaseStatus: (id, status, adminNotes) =>
      request(`/admin/tokens/purchases/${id}/status`, {
        method: 'PATCH',
        body: { status, adminNotes },
      }),
    // Staking
    getAllStakers: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/tokens/staking?${query}`)
    },
    getStakingStats: () => request('/admin/tokens/staking/stats'),
    getStakingHistory: (params = {}) => {
      const query = new URLSearchParams(params).toString()
      return request(`/admin/tokens/staking/history?${query}`)
    },
  },

  // ============================
  // SETTINGS
  // ============================
  settings: {
    getAll: () => request('/admin/settings'),
    updateFees: (data) =>
      request('/admin/settings/fees', {
        method: 'PUT',
        body: data,
      }),
    updateToken: (data) =>
      request('/admin/settings/token', {
        method: 'PUT',
        body: data,
      }),
    updateStaking: (data) =>
      request('/admin/settings/staking', {
        method: 'PUT',
        body: data,
      }),
    updatePlatform: (data) =>
      request('/admin/settings/platform', {
        method: 'PUT',
        body: data,
      }),
    updateWallets: (data) =>
      request('/admin/settings/wallets', {
        method: 'PUT',
        body: data,
      }),
    // Announcements
    addAnnouncement: (data) =>
      request('/admin/settings/announcements', {
        method: 'POST',
        body: data,
      }),
    deleteAnnouncement: (id) =>
      request(`/admin/settings/announcements/${id}`, {
        method: 'DELETE',
      }),
    toggleAnnouncement: (id) =>
      request(`/admin/settings/announcements/${id}/toggle`, {
        method: 'PATCH',
      }),
  },
}

export default api
