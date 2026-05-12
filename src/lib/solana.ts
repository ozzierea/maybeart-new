import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';

// Network config
export const NETWORK = (process.env.NEXT_PUBLIC_SOLANA_NETWORK as 'devnet' | 'mainnet-beta') || 'devnet';
export const RPC_URL = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl(NETWORK);

// Connection instance
export const connection = new Connection(RPC_URL, 'confirmed');

// Platform wallet addresses (from env)
// NOTE: seller wallet is NOT here - it's dynamic per NFT (each artist's wallet)
export const PLATFORM_WALLETS = {
  grants: process.env.NEXT_PUBLIC_GRANTS_WALLET || '',
  treasury: process.env.NEXT_PUBLIC_TREASURY_WALLET || '',
  operations: process.env.NEXT_PUBLIC_OPERATIONS_WALLET || '',
};

// Fee distribution (percentages)
export const FEE_DISTRIBUTION = {
  seller: 75,       // 75% to seller
  grants: 10,       // 10% to grants fund
  treasury: 5,      // 5% to treasury
  operations: 10,   // 10% to operations
};

// $MAYBEART Token
export const MAYBEART_TOKEN = {
  mint: process.env.NEXT_PUBLIC_TOKEN_MINT_ADDRESS || process.env.NEXT_PUBLIC_TOKEN_MINT || '',
  decimals: 9,
  symbol: '$MAYBEART',
  name: 'MaybeArt Token',
};

// Staking config
export const STAKING_CONFIG = {
  tokensPerVote: 100,  // 100 tokens = 1 vote
  maxVotesPerWallet: 1, // 1 vote per wallet per round
};

// Helper: Shorten wallet address
export const shortenAddress = (address: string, chars = 4): string => {
  if (!address) return '';
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
};

// Helper: Convert SOL to lamports
export const solToLamports = (sol: number): number => {
  return Math.round(sol * 1_000_000_000);
};

// Helper: Convert lamports to SOL
export const lamportsToSol = (lamports: number): number => {
  return lamports / 1_000_000_000;
};

// Helper: Get explorer URL
export const getExplorerUrl = (type: 'tx' | 'address', value: string): string => {
  const base = 'https://explorer.solana.com';
  const cluster = NETWORK === 'devnet' ? '?cluster=devnet' : '';
  return `${base}/${type}/${value}${cluster}`;
};

// Helper: Format SOL amount to avoid floating point display issues (e.g., 0.30000000000000004)
export const formatSOL = (value: number, decimals: number = 4): number => {
  return parseFloat(value.toFixed(decimals));
};

// Helper: Validate Solana address
export const isValidSolanaAddress = (address: string): boolean => {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
};
