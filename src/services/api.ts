/**
 * MaybeArt Frontend API Service
 * Fetches data from backend API, returns empty data when backend is unavailable
 */

import type { NFT, Auction, Artist, GrantApplicant } from '@/data/dummyData';
import { API_BASE } from '@/lib/utils';

// ============================================
// DATA MAPPERS (backend → frontend shape)
// ============================================

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapNft(raw: any): NFT {
  const creator = raw.creator || {};
  return {
    ...raw,
    id: raw._id || raw.id || '',
    title: raw.title || '',
    description: raw.description || '',
    image: raw.image || '',
    price: raw.price || 0,
    currency: raw.currency || 'SOL',
    artist: {
      id: creator._id || creator.id || '',
      name: creator.displayName || creator.name || 'Unknown',
      avatar: creator.avatar || '',
      walletAddress: creator.walletAddress || '',
      verified: creator.isVerified || creator.verified || false,
      totalSales: creator.totalSales || 0,
    },
    category: raw.category || '',
    type: raw.type || 'digital',
    isAuction: raw.listingType === 'auction' || raw.isAuction || false,
    likes: raw.stats?.likes ?? raw.likes ?? 0,
    createdAt: raw.createdAt || '',
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapNftArray(data: any): NFT[] {
  const items = Array.isArray(data) ? data : [];
  return items.map(mapNft);
}

// ============================================
// GENERIC FETCH WITH EMPTY FALLBACK
// ============================================

async function fetchApi<T>(endpoint: string, fallback: T, showError = false): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(5000), // 5s timeout
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `API Error ${res.status}`);
    }

    const json = await res.json();
    console.log(`[API] GET ${endpoint} - SUCCESS`);
    return json.data || json;
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    console.warn(`[API] GET ${endpoint} - FAILED: ${errorMsg}`);
    return fallback;
  }
}

async function fetchApiAuth<T>(endpoint: string, token: string, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `API Error ${res.status}`);
    }

    const json = await res.json();
    console.log(`[API] GET ${endpoint} - SUCCESS (authenticated)`);
    return json.data || json;
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    console.warn(`[API] GET ${endpoint} - FAILED: ${errorMsg}`);
    return fallback;
  }
}

async function postApi<T>(endpoint: string, body: Record<string, unknown>, fallback: T): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.message || `API Error ${res.status}`);
    }

    const json = await res.json();
    console.log(`[API] POST ${endpoint} - SUCCESS`);
    return json.data || json;
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    console.warn(`[API] POST ${endpoint} - FAILED: ${errorMsg}`);
    return fallback;
  }
}

async function putApiAuth<T>(endpoint: string, token: string, body: Record<string, unknown>, fallback: T): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `API Error ${res.status}`);
  }

  const json = await res.json();
  console.log(`[API] PUT ${endpoint} - SUCCESS (authenticated)`);
  return json.data || json;
}

async function patchApiAuth<T>(endpoint: string, token: string, body: Record<string, unknown>, fallback: T): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `API Error ${res.status}`);
  }

  const json = await res.json();
  console.log(`[API] PATCH ${endpoint} - SUCCESS (authenticated)`);
  return json.data || json;
}

async function postApiAuth<T>(endpoint: string, token: string, body: Record<string, unknown>, fallback: T): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `API Error ${res.status}`);
  }

  const json = await res.json();
  console.log(`[API] POST ${endpoint} - SUCCESS (authenticated)`);
  return json.data || json;
}

// ============================================
// AUTH API
// ============================================

export const authService = {
  walletLogin: async (walletAddress: string): Promise<{ token: string; user: Record<string, any> } | null> => {
    try {
      const res = await fetch(`${API_BASE}/auth/wallet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress }),
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        // Re-throw ban errors so Navbar can detect and auto-disconnect
        if (errorData.banned || res.status === 403) {
          const banError: any = new Error(errorData.message || 'Account banned');
          banError.banned = true;
          banError.reason = errorData.reason || '';
          throw banError;
        }
        throw new Error(errorData.message || `API Error ${res.status}`);
      }

      const json = await res.json();
      console.log('[API] POST /auth/wallet - SUCCESS');
      // Backend returns { success, token, data: { user fields } }
      return { token: json.token, user: json.data || {} };
    } catch (err: any) {
      // Propagate ban errors to Navbar
      if (err.banned) throw err;
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      console.warn(`[API] POST /auth/wallet - FAILED: ${errorMsg}`);
      return null;
    }
  },

  getMe: (token: string) => {
    return fetchApiAuth<Record<string, any> | null>('/auth/me', token, null);
  },

  checkWallet: (walletAddress: string) => {
    return fetchApi<{ exists: boolean; user: Record<string, any> | null }>(`/auth/check/${walletAddress}`, { exists: false, user: null });
  },
};

// ============================================
// NFT API
// ============================================

export const nftService = {
  getAll: async (params?: { category?: string; type?: string; page?: number; limit?: number }) => {
    const query = params
      ? '?' + new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v !== undefined && v !== null)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    const data = await fetchApi<any[]>(`/nfts${query}`, []);
    return mapNftArray(data);
  },

  getById: async (id: string) => {
    const data = await fetchApi<any>(`/nfts/${id}`, null);
    return data ? mapNft(data) : null;
  },

  getCategories: () => {
    return fetchApi<string[]>('/nfts/categories', ['All', 'Digital Art', 'Painting', 'Photography', 'Illustration', 'Abstract', '3D Art', 'Music']);
  },

  getByCreator: async (userId: string) => {
    const data = await fetchApi<any[]>(`/nfts/creator/${userId}`, []);
    return mapNftArray(data);
  },

  getByOwner: async (userId: string) => {
    const data = await fetchApi<any[]>(`/nfts/owned/${userId}`, []);
    return mapNftArray(data);
  },

  getMyCreated: async (token: string) => {
    const data = await fetchApiAuth<any>('/nfts/created/me', token, { nfts: [] });
    const nfts = data?.nfts || data || [];
    return mapNftArray(nfts);
  },
  getMyOwned: async (token: string) => {
    const data = await fetchApiAuth<any>('/nfts/owned/me', token, { nfts: [] });
    const nfts = data?.nfts || data || [];
    return mapNftArray(nfts);
  },

  toggleLike: async (nftId: string, token: string) => {
    try {
      const res = await fetch(`${API_BASE}/nfts/${nftId}/like`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) {
        console.warn(`[API] PATCH /nfts/${nftId}/like - FAILED: ${res.status}`);
        return null;
      }
      const json = await res.json();
      console.log(`[API] PATCH /nfts/${nftId}/like - SUCCESS`, json.data || json);
      return json.data || json; // { liked: boolean, likes: number }
    } catch (err) {
      console.error(`[API] PATCH /nfts/${nftId}/like - ERROR:`, err);
      return null;
    }
  },

  incrementView: async (nftId: string) => {
    const res = await fetch(`${API_BASE}/nfts/${nftId}/view`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json.data || json; // { views: number }
  },
};

// ============================================
// AUCTION API
// ============================================

export const auctionService = {
  getAll: (params?: { status?: string; page?: number; limit?: number }) => {
    const query = params
      ? '?' + new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v !== undefined && v !== null)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    return fetchApi<Auction[]>(`/auctions${query}`, []);
  },

  getActive: () => {
    return fetchApi<Auction[]>('/auctions/active', []);
  },

  getById: (id: string) => {
    return fetchApi<Auction | null>(`/auctions/${id}`, null);
  },

  getEndingSoon: () => {
    return fetchApi<Auction[]>('/auctions/ending-soon', []);
  },

  endAuction: async (auctionId: string, token: string) => {
    try {
      const res = await fetch(`${API_BASE}/auctions/${auctionId}/end`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data || json;
    } catch {
      return null;
    }
  },

  claimNFT: async (auctionId: string, token: string, data: {
    mintAddress: string;
    signature?: string;
    metadataUri?: string;
    imageUri?: string;
  }) => {
    try {
      const res = await fetch(`${API_BASE}/auctions/${auctionId}/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(15000),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `API Error ${res.status}`);
      }

      const json = await res.json();
      console.log(`[API] POST /auctions/${auctionId}/claim - SUCCESS`);
      return json.data || json;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      console.warn(`[API] POST /auctions/${auctionId}/claim - FAILED: ${errorMsg}`);
      throw err;
    }
  },
};

// ============================================
// LISTING API
// ============================================

export const listingService = {
  getAll: (params?: { page?: number; limit?: number }) => {
    const query = params
      ? '?' + new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v !== undefined && v !== null)
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    return fetchApi(`/listings${query}`, []);
  },

  getMyListings: (token: string) => {
    return fetchApiAuth('/listings/user/me', token, []);
  },
};

// ============================================
// GRANT API
// ============================================

export const grantService = {
  getActiveRound: () => {
    return fetchApi<any>('/grants/rounds/active', null);
  },

  getApplicants: (roundId: string) => {
    return fetchApi<GrantApplicant[]>(`/grants/rounds/${roundId}/applications`, []);
  },

  getFund: () => {
    return fetchApi<any>('/grants/rounds/active', null);
  },

  voteForApplication: (applicationId: string, token: string) => {
    return postApiAuth<any>(`/grants/applications/${applicationId}/vote`, token, {}, null);
  },

  getMyVote: (roundId: string, token: string) => {
    return fetchApiAuth<any>(`/grants/rounds/${roundId}/my-vote`, token, { hasVoted: false, votedFor: null });
  },
};

// ============================================
// TOKEN API
// ============================================

export const tokenService = {
  getPrice: async () => {
    const data = await fetchApi<any>('/tokens/price', {});
    return {
      name: 'MAYBEART',
      symbol: '$MAYBEART',
      price: data?.pricePerToken || data?.price || 0.002,
      currency: 'SOL',
      totalSupply: '100,000,000',
      circulatingSupply: '0',
    };
  },

  getStats: async () => {
    const data = await fetchApi<any>('/tokens/stats', {});
    return {
      name: 'MAYBEART',
      symbol: '$MAYBEART',
      price: data?.pricePerToken || data?.price || 0.002,
      currency: 'SOL',
      totalSupply: '100,000,000',
      circulatingSupply: '0',
    };
  },
};

// ============================================
// STAKING API
// ============================================

export const stakingService = {
  getStats: () => {
    return fetchApi('/staking/stats', {
      totalStaked: 0,
      stakers: 0,
      apy: 0,
    });
  },

  getMyInfo: (token: string) => {
    return fetchApiAuth('/staking/me', token, {
      stakedTokens: 0,
      votingPower: 0,
      availableTokens: 0,
    });
  },
};

// ============================================
// ORDER API
// ============================================

export const orderService = {
  getMyPurchases: (token: string) => {
    return fetchApiAuth('/orders/my-purchases', token, []);
  },

  getMySales: (token: string) => {
    return fetchApiAuth('/orders/my-sales', token, []);
  },

  getById: (id: string, token: string) => {
    return fetchApiAuth(`/orders/${id}`, token, null);
  },

  confirmDelivery: (id: string, token: string) => {
    return patchApiAuth(`/orders/${id}/delivered`, token, {}, null);
  },

  updateShipping: (id: string, token: string, data: Record<string, unknown>) => {
    return patchApiAuth(`/orders/${id}/shipping`, token, data, null);
  },

  cancelOrder: (id: string, token: string, reason: string) => {
    return patchApiAuth(`/orders/${id}/cancel`, token, { reason }, null);
  },

  openDispute: (id: string, token: string, reason: string) => {
    return postApiAuth(`/orders/${id}/dispute`, token, { reason }, null);
  },

  claimNFT: (id: string, token: string, data: { mintAddress: string; signature?: string; metadataUri?: string; imageUri?: string }) => {
    return postApiAuth(`/orders/${id}/claim`, token, data as Record<string, unknown>, null);
  },
};

// ============================================
// BID API
// ============================================

export const bidService = {
  getMyBids: (token: string) => {
    return fetchApiAuth('/bids/me', token, []);
  },

  getByAuction: (auctionId: string) => {
    return fetchApi(`/bids/auction/${auctionId}`, []);
  },
};

// ============================================
// USER API
// ============================================

export const userService = {
  getProfile: (token: string) => {
    return fetchApiAuth<Record<string, any> | null>('/users/profile', token, null);
  },

  getStats: (token: string) => {
    return fetchApiAuth<Record<string, any>>('/users/profile', token, { totalNFTs: 0, totalSales: 0, totalBids: 0, stakedTokens: 0, votingPower: 0, availableTokens: 0 });
  },

  updateProfile: (token: string, data: Record<string, unknown>) => {
    return putApiAuth<Record<string, any> | null>('/users/profile', token, data, null);
  },
};

// ============================================
// ARTISTS API
// ============================================

export const artistService = {
  getAll: async (): Promise<Artist[]> => {
    // Fetch all active users (not just role=artist, since everyone defaults to 'user')
    const result = await fetchApi<any>('/users?limit=100', { users: [] });
    const rawUsers = Array.isArray(result) ? result : (result.users || []);
    // Map backend user shape to Artist interface
    return rawUsers.map((u: any) => ({
      id: u._id || u.id || '',
      name: u.displayName || 'Unknown',
      avatar: u.avatar || '',
      walletAddress: u.walletAddress || '',
      verified: u.isVerified || false,
      totalSales: u.stats?.nftsSold || u.stats?.totalSales || 0,
    }));
  },

  getById: (id: string) => {
    return fetchApi<Artist | null>(`/users/${id}`, null);
  },
};

// ============================================
// AGREEMENT API
// ============================================

export const agreementService = {
  signSeller: (token: string, data: {
    nftId: string;
    copyrightTransfer: 'license_only' | 'full_copyright';
    signerName: string;
    signatureWallet: string;
  }) => {
    return postApiAuth('/agreements/seller', token, data as Record<string, unknown>, null);
  },

  signBuyer: (token: string, data: {
    nftId: string;
    signerName: string;
    signatureWallet: string;
  }) => {
    return postApiAuth('/agreements/buyer', token, data as Record<string, unknown>, null);
  },

  signBidder: (token: string, data: {
    nftId: string;
    signerName: string;
    signatureWallet: string;
  }) => {
    return postApiAuth('/agreements/bidder', token, data as Record<string, unknown>, null);
  },

  signTokenPurchase: (token: string, data: {
    tokenAmount: number;
    signerName: string;
    signatureWallet: string;
  }) => {
    return postApiAuth('/agreements/token-purchase', token, data as Record<string, unknown>, null);
  },

  check: (nftId: string, token: string, type: 'seller_listing' | 'buyer_purchase') => {
    return fetchApiAuth<{ signed: boolean; agreement: any }>(`/agreements/check/${nftId}?type=${type}`, token, { signed: false, agreement: null });
  },

  getByNFT: (nftId: string, token: string) => {
    return fetchApiAuth('/agreements/nft/' + nftId, token, []);
  },

  getMine: (token: string) => {
    return fetchApiAuth('/agreements/me', token, []);
  },
};

// ============================================
// ROYALTY SHARES API
// ============================================

export const royaltyShareService = {
  purchase: (token: string, data: {
    nftId: string;
    shares: number;
    txSignature?: string;
  }) => {
    return postApiAuth('/royalty-shares/purchase', token, data as Record<string, unknown>, null);
  },

  getByNFT: (nftId: string) => {
    return fetchApi<any>(`/royalty-shares/nft/${nftId}`, { shares: [], ownership: [], totalSharesSold: 0 });
  },

  getMine: (token: string) => {
    return fetchApiAuth('/royalty-shares/me', token, []);
  },

  completePurchase: (token: string, id: string, txSignature: string) => {
    return postApiAuth(`/royalty-shares/purchase/${id}/complete`, token, { txSignature }, null);
  },

  getMyEarnings: (token: string) => {
    return fetchApiAuth('/royalty-shares/earnings', token, {
      shares: [],
      summary: { totalEarnings: 0, totalShares: 0, totalInvested: 0, uniqueNFTs: 0 },
      earningsHistory: [],
    });
  },
};
