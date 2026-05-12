/**
 * Token Rewards - Frontend utility for $MAYBEART token gifts
 *
 * After an NFT purchase, this calls the backend to send:
 * - Gift tokens to the buyer (loyalty reward)
 * - 5% worth tokens to the artist (platform perks)
 *
 * Token rewards are SUPPLEMENTARY - they should never block or fail the purchase.
 */

import { API_BASE } from '@/lib/utils';

export interface TokenRewardResult {
  buyerReward: {
    success: boolean;
    tokenAmount: number;
    signature: string;
  } | null;
  artistReward: {
    success: boolean;
    tokenAmount: number;
    signature: string;
  } | null;
  errors: string[];
}

export interface RewardConfig {
  buyerGiftAmount: number;
  artistRewardPercent: number;
  tokenPriceSol: number;
  tokenSymbol: string;
}

/**
 * Request token rewards after NFT purchase
 * Called after SOL payment is confirmed
 *
 * @param buyerWallet - Buyer's wallet address
 * @param artistWallet - Artist/seller's wallet address
 * @param salePriceSol - Sale price in SOL
 * @param nftId - NFT ID (optional, for tracking)
 * @param txSignature - Payment transaction signature (optional)
 * @returns Token reward results
 */
export const requestPurchaseRewards = async (
  buyerWallet: string,
  artistWallet: string,
  salePriceSol: number,
  nftId?: string,
  txSignature?: string
): Promise<TokenRewardResult | null> => {
  try {
    const token = localStorage.getItem('maybeart_token');
    if (!token) {
      console.warn('[TOKEN-REWARD] No auth token, skipping rewards');
      return null;
    }

    console.log('[TOKEN-REWARD] Requesting purchase rewards...');
    console.log(`  Buyer: ${buyerWallet}`);
    console.log(`  Artist: ${artistWallet}`);
    console.log(`  Sale: ${salePriceSol} SOL`);

    const response = await fetch(`${API_BASE}/tokens/reward/purchase`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        buyerWallet,
        artistWallet,
        salePriceSol,
        nftId,
        txSignature,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      console.warn('[TOKEN-REWARD] Backend returned error:', errData.message || response.status);
      return null;
    }

    const data = await response.json();
    const result = data.data as TokenRewardResult;

    if (result.buyerReward?.success) {
      console.log(`[TOKEN-REWARD] Buyer received ${result.buyerReward.tokenAmount} $MAYBEART`);
    }
    if (result.artistReward?.success) {
      console.log(`[TOKEN-REWARD] Artist received ${result.artistReward.tokenAmount} $MAYBEART`);
    }
    if (result.errors?.length > 0) {
      console.warn('[TOKEN-REWARD] Some rewards failed:', result.errors);
    }

    return result;
  } catch (err) {
    // Token rewards should never fail the purchase flow
    console.error('[TOKEN-REWARD] Request failed (non-blocking):', err);
    return null;
  }
};

/**
 * Fetch token reward configuration from backend
 */
export const fetchRewardConfig = async (): Promise<RewardConfig | null> => {
  try {
    const response = await fetch(`${API_BASE}/tokens/reward-config`);
    if (!response.ok) return null;
    const data = await response.json();
    return data.data as RewardConfig;
  } catch {
    return null;
  }
};

/**
 * Fetch on-chain $MAYBEART token balance for a wallet
 */
export const fetchChainTokenBalance = async (walletAddress: string): Promise<number> => {
  try {
    const response = await fetch(`${API_BASE}/tokens/chain-balance/${walletAddress}`);
    if (!response.ok) return 0;
    const data = await response.json();
    return data.data?.tokenBalance || 0;
  } catch {
    return 0;
  }
};
