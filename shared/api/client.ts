/**
 * MaybeArt API Client
 * Centralized API service for both Main Site and Admin Panel
 */

import { API_ENDPOINTS } from '../constants'
import { ApiResponse } from '../types'

// ============================================
// API CLIENT CLASS
// ============================================

class ApiClient {
  private baseUrl: string
  private authToken: string | null = null

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || this.getBaseUrl()
  }

  private getBaseUrl(): string {
    // Check for environment variable (works in both Next.js and Vite)
    if (typeof window !== 'undefined') {
      // Browser environment
      const win = window as unknown as { ENV?: { API_URL?: string } }
      if (win?.ENV?.API_URL) return win.ENV.API_URL
      if (typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL) {
        return process.env.NEXT_PUBLIC_API_URL
      }
      // Vite environment
      try {
        const viteEnv = (import.meta as any)?.env
        if (viteEnv?.VITE_API_URL) return viteEnv.VITE_API_URL
      } catch {
        // Not in Vite environment
      }
      return process.env.NEXT_PUBLIC_API_URL || ''
    }
    // Server environment
    return process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || ''
  }

  // ============================================
  // AUTH TOKEN MANAGEMENT
  // ============================================

  setAuthToken(token: string | null): void {
    this.authToken = token
  }

  getAuthToken(): string | null {
    return this.authToken
  }

  // ============================================
  // REQUEST METHODS
  // ============================================

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    }

    // Add auth token if available
    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || 'API request failed')
      }

      return {
        success: true,
        data: data.data || data,
        message: data.message,
        pagination: data.pagination,
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error'
      return {
        success: false,
        data: null as unknown as T,
        error: errorMessage,
      }
    }
  }

  async get<T>(endpoint: string, params?: Record<string, unknown>): Promise<ApiResponse<T>> {
    let url = endpoint
    if (params) {
      const searchParams = new URLSearchParams()
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.append(key, String(value))
        }
      })
      const query = searchParams.toString()
      if (query) url += `?${query}`
    }
    return this.request<T>(url, { method: 'GET' })
  }

  async post<T>(endpoint: string, data?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async put<T>(endpoint: string, data?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async patch<T>(endpoint: string, data?: unknown): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    })
  }

  async delete<T>(endpoint: string): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { method: 'DELETE' })
  }
}

// ============================================
// API INSTANCE
// ============================================

export const api = new ApiClient()

// ============================================
// API SERVICE METHODS
// ============================================

import type {
  User,
  NFT,
  Auction,
  Bid,
  Order,
  Grant,
  GrantApplicant,
  StakingInfo,
  Transaction,
  Dispute,
  Report,
  DashboardStats,
  PlatformWallet,
} from '../types'

// --- AUTH ---
export const authApi = {
  login: (email: string, password: string) =>
    api.post<{ user: User; token: string }>(API_ENDPOINTS.LOGIN, { email, password }),

  logout: () => api.post(API_ENDPOINTS.LOGOUT),

  register: (data: { name: string; email: string; password: string; walletAddress: string }) =>
    api.post<User>(API_ENDPOINTS.REGISTER, data),

  verifyWallet: (walletAddress: string, signature: string) =>
    api.post<{ user: User; token: string }>(API_ENDPOINTS.VERIFY_WALLET, {
      walletAddress,
      signature,
    }),
}

// --- USERS ---
export const usersApi = {
  getAll: (params?: { page?: number; limit?: number; role?: string; status?: string }) =>
    api.get<User[]>(API_ENDPOINTS.USERS, params),

  getById: (id: string) => api.get<User>(`${API_ENDPOINTS.USERS}/${id}`),

  getProfile: () => api.get<User>(API_ENDPOINTS.USER_PROFILE),

  updateProfile: (data: Partial<User>) => api.put<User>(API_ENDPOINTS.USER_PROFILE, data),

  verify: (id: string) => api.post(`${API_ENDPOINTS.USERS}/${id}/verify`),

  suspend: (id: string, reason: string) =>
    api.post(`${API_ENDPOINTS.USERS}/${id}/suspend`, { reason }),

  ban: (id: string, reason: string) =>
    api.post(`${API_ENDPOINTS.USERS}/${id}/ban`, { reason }),
}

// --- NFTs ---
export const nftsApi = {
  getAll: (params?: {
    page?: number
    limit?: number
    category?: string
    type?: string
    status?: string
  }) => api.get<NFT[]>(API_ENDPOINTS.NFTS, params),

  getById: (id: string) => api.get<NFT>(`${API_ENDPOINTS.NFTS}/${id}`),

  create: (data: Partial<NFT>) => api.post<NFT>(API_ENDPOINTS.NFTS, data),

  update: (id: string, data: Partial<NFT>) => api.put<NFT>(`${API_ENDPOINTS.NFTS}/${id}`, data),

  delete: (id: string) => api.delete(`${API_ENDPOINTS.NFTS}/${id}`),

  mint: (id: string) => api.post<NFT>(`${API_ENDPOINTS.NFT_MINT}/${id}`),

  list: (id: string, price: number, currency: string) =>
    api.post<NFT>(`${API_ENDPOINTS.NFT_LIST}/${id}`, { price, currency }),

  approve: (id: string) => api.post(`${API_ENDPOINTS.ADMIN_NFTS}/${id}/approve`),

  reject: (id: string, reason: string) =>
    api.post(`${API_ENDPOINTS.ADMIN_NFTS}/${id}/reject`, { reason }),

  feature: (id: string) => api.post(`${API_ENDPOINTS.ADMIN_NFTS}/${id}/feature`),
}

// --- AUCTIONS ---
export const auctionsApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string }) =>
    api.get<Auction[]>(API_ENDPOINTS.AUCTIONS, params),

  getById: (id: string) => api.get<Auction>(`${API_ENDPOINTS.AUCTIONS}/${id}`),

  create: (data: Partial<Auction>) => api.post<Auction>(API_ENDPOINTS.AUCTIONS, data),

  placeBid: (auctionId: string, amount: number) =>
    api.post<Bid>(`${API_ENDPOINTS.AUCTIONS}/${auctionId}/bids`, { amount }),

  cancel: (id: string, reason: string) =>
    api.post(`${API_ENDPOINTS.AUCTIONS}/${id}/cancel`, { reason }),

  feature: (id: string) => api.post(`${API_ENDPOINTS.AUCTIONS}/${id}/feature`),
}

// --- ORDERS ---
export const ordersApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; type?: string }) =>
    api.get<Order[]>(API_ENDPOINTS.ORDERS, params),

  getById: (id: string) => api.get<Order>(`${API_ENDPOINTS.ORDERS}/${id}`),

  create: (data: Partial<Order>) => api.post<Order>(API_ENDPOINTS.ORDERS, data),

  updateStatus: (id: string, status: string) =>
    api.patch<Order>(`${API_ENDPOINTS.ORDERS}/${id}/status`, { status }),

  ship: (id: string, trackingNumber: string, carrier: string) =>
    api.post(`${API_ENDPOINTS.ORDERS}/${id}/ship`, { trackingNumber, carrier }),

  deliver: (id: string) => api.post(`${API_ENDPOINTS.ORDERS}/${id}/deliver`),

  refund: (id: string, reason: string) =>
    api.post(`${API_ENDPOINTS.ORDERS}/${id}/refund`, { reason }),
}

// --- GRANTS ---
export const grantsApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string }) =>
    api.get<Grant[]>(API_ENDPOINTS.GRANTS, params),

  getById: (id: string) => api.get<Grant>(`${API_ENDPOINTS.GRANTS}/${id}`),

  apply: (grantId: string, data: Partial<GrantApplicant>) =>
    api.post<GrantApplicant>(API_ENDPOINTS.GRANT_APPLY, { grantId, ...data }),

  vote: (grantId: string, applicantId: string) =>
    api.post(API_ENDPOINTS.GRANT_VOTE, { grantId, applicantId }),

  create: (data: Partial<Grant>) => api.post<Grant>(API_ENDPOINTS.ADMIN_GRANTS, data),

  update: (id: string, data: Partial<Grant>) =>
    api.put<Grant>(`${API_ENDPOINTS.ADMIN_GRANTS}/${id}`, data),

  selectWinner: (id: string, applicantId: string) =>
    api.post(`${API_ENDPOINTS.ADMIN_GRANTS}/${id}/winner`, { applicantId }),
}

// --- STAKING ---
export const stakingApi = {
  getInfo: () => api.get<StakingInfo>(API_ENDPOINTS.STAKING),

  stake: (amount: number) => api.post<StakingInfo>(API_ENDPOINTS.STAKE, { amount }),

  unstake: (amount: number) => api.post<StakingInfo>(API_ENDPOINTS.UNSTAKE, { amount }),
}

// --- TOKENS ---
export const tokensApi = {
  getInfo: () => api.get(API_ENDPOINTS.TOKENS),

  buy: (amount: number, paymentMethod: 'sol' | 'card') =>
    api.post(API_ENDPOINTS.TOKEN_BUY, { amount, paymentMethod }),
}

// --- TRANSACTIONS ---
export const transactionsApi = {
  getAll: (params?: { page?: number; limit?: number; type?: string; status?: string }) =>
    api.get<Transaction[]>(API_ENDPOINTS.TRANSACTIONS, params),

  getById: (id: string) => api.get<Transaction>(`${API_ENDPOINTS.TRANSACTIONS}/${id}`),
}

// --- DISPUTES (Admin) ---
export const disputesApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; priority?: string }) =>
    api.get<Dispute[]>(API_ENDPOINTS.ADMIN_DISPUTES, params),

  getById: (id: string) => api.get<Dispute>(`${API_ENDPOINTS.ADMIN_DISPUTES}/${id}`),

  resolve: (id: string, resolution: string, notes: string) =>
    api.post(`${API_ENDPOINTS.ADMIN_DISPUTES}/${id}/resolve`, { resolution, notes }),

  addMessage: (id: string, message: string) =>
    api.post(`${API_ENDPOINTS.ADMIN_DISPUTES}/${id}/messages`, { message }),
}

// --- REPORTS (Admin) ---
export const reportsApi = {
  getAll: (params?: { page?: number; limit?: number; status?: string; type?: string }) =>
    api.get<Report[]>(API_ENDPOINTS.ADMIN_REPORTS, params),

  getById: (id: string) => api.get<Report>(`${API_ENDPOINTS.ADMIN_REPORTS}/${id}`),

  resolve: (id: string, action: string, notes: string) =>
    api.post(`${API_ENDPOINTS.ADMIN_REPORTS}/${id}/resolve`, { action, notes }),

  dismiss: (id: string, reason: string) =>
    api.post(`${API_ENDPOINTS.ADMIN_REPORTS}/${id}/dismiss`, { reason }),
}

// --- WALLETS (Admin) ---
export const walletsApi = {
  getAll: () => api.get<PlatformWallet[]>(API_ENDPOINTS.ADMIN_WALLETS),

  getById: (id: string) => api.get<PlatformWallet>(`${API_ENDPOINTS.ADMIN_WALLETS}/${id}`),

  getTransactions: (id: string, params?: { page?: number; limit?: number }) =>
    api.get<Transaction[]>(`${API_ENDPOINTS.ADMIN_WALLETS}/${id}/transactions`, params),
}

// --- ADMIN DASHBOARD ---
export const adminApi = {
  getStats: () => api.get<DashboardStats>(API_ENDPOINTS.ADMIN_STATS),
}

// ============================================
// EXPORT ALL
// ============================================

export default api
