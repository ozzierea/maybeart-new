import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import { WalletContextState } from '@solana/wallet-adapter-react';
import { connection, PLATFORM_WALLETS, FEE_DISTRIBUTION, solToLamports } from './solana';
import { requestPurchaseRewards, TokenRewardResult } from './tokenRewards';

interface BuyNFTParams {
  priceInSol: number;
  sellerWallet: string;
  nftMintAddress: string;
}

interface MintAndBuyParams {
  priceInSol: number;
  sellerWallet: string;
  nftTitle: string;
  nftDescription: string;
  nftCategory: string;
  nftType: 'digital' | 'physical';
  nftImageUrl: string;
  royaltyPercent: number;
  useEscrow?: boolean;
  nftAudioUrl?: string;
  isMusic?: boolean;
  musicDetails?: { genre?: string; duration?: number; bpm?: number };
}

interface TransferResult {
  signature: string;
  breakdown: {
    seller: number;
    grants: number;
    treasury: number;
    operations: number;
  };
  tokenRewards?: TokenRewardResult | null;
}

interface MintAndBuyResult {
  paymentSignature: string;
  mintAddress: string;
  metadataUri: string;
  breakdown: {
    seller: number;
    grants: number;
    treasury: number;
    operations: number;
  };
  tokenRewards?: TokenRewardResult | null;
}

// Build a transaction that distributes payment to 4 wallets
// When useEscrow is true (physical art), seller's 75% goes to treasury as escrow
export const buildDistributionTransaction = async (
  buyerPublicKey: PublicKey,
  priceInSol: number,
  sellerWallet: string,
  useEscrow = false
): Promise<Transaction> => {
  const totalLamports = solToLamports(priceInSol);

  // Calculate distribution amounts
  const sellerAmount = Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100));
  const grantsAmount = Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100));
  const treasuryAmount = Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100));
  const operationsAmount = totalLamports - sellerAmount - grantsAmount - treasuryAmount; // Remainder to operations

  // Log payment distribution for debugging
  console.log('\n========== SOL PAYMENT DISTRIBUTION ==========');
  console.log(`Total Price: ${priceInSol} SOL (${totalLamports} lamports)`);
  console.log(`Buyer Wallet: ${buyerPublicKey.toBase58()}`);
  console.log(`Escrow Mode: ${useEscrow ? 'YES (physical art)' : 'NO (digital)'}`);
  console.log('-----------------------------------------------');
  if (useEscrow) {
    console.log(`Escrow (75%):     ${sellerAmount / LAMPORTS_PER_SOL} SOL → ${PLATFORM_WALLETS.treasury || 'NOT SET!'} (held for seller: ${sellerWallet})`);
  } else {
    console.log(`Seller (75%):     ${sellerAmount / LAMPORTS_PER_SOL} SOL → ${sellerWallet}`);
  }
  console.log(`Grants (10%):     ${grantsAmount / LAMPORTS_PER_SOL} SOL → ${PLATFORM_WALLETS.grants || 'NOT SET!'}`);
  console.log(`Treasury (5%):    ${treasuryAmount / LAMPORTS_PER_SOL} SOL → ${PLATFORM_WALLETS.treasury || 'NOT SET!'}`);
  console.log(`Operations (10%): ${operationsAmount / LAMPORTS_PER_SOL} SOL → ${PLATFORM_WALLETS.operations || 'NOT SET!'}`);
  console.log('===============================================\n');

  // Warn if any platform wallet is missing
  if (!PLATFORM_WALLETS.grants) console.warn('WARNING: GRANTS wallet not set! Transfer will be skipped.');
  if (!PLATFORM_WALLETS.treasury) console.warn('WARNING: TREASURY wallet not set! Transfer will be skipped.');
  if (!PLATFORM_WALLETS.operations) console.warn('WARNING: OPERATIONS wallet not set! Transfer will be skipped.');

  const transaction = new Transaction();
  let transferCount = 0;

  // Transfer seller's portion (75%)
  // In escrow mode: goes to treasury wallet (held until buyer confirms delivery)
  // In normal mode: goes directly to seller
  const sellerDestination = useEscrow
    ? (PLATFORM_WALLETS.treasury ? new PublicKey(PLATFORM_WALLETS.treasury) : new PublicKey(sellerWallet))
    : new PublicKey(sellerWallet);

  transaction.add(
    SystemProgram.transfer({
      fromPubkey: buyerPublicKey,
      toPubkey: sellerDestination,
      lamports: sellerAmount,
    })
  );
  transferCount++;

  // Transfer to grants wallet (10%)
  if (PLATFORM_WALLETS.grants) {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: buyerPublicKey,
        toPubkey: new PublicKey(PLATFORM_WALLETS.grants),
        lamports: grantsAmount,
      })
    );
    transferCount++;
  }

  // Transfer to treasury wallet (5%)
  if (PLATFORM_WALLETS.treasury) {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: buyerPublicKey,
        toPubkey: new PublicKey(PLATFORM_WALLETS.treasury),
        lamports: treasuryAmount,
      })
    );
    transferCount++;
  }

  // Transfer to operations wallet (10%)
  if (PLATFORM_WALLETS.operations) {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: buyerPublicKey,
        toPubkey: new PublicKey(PLATFORM_WALLETS.operations),
        lamports: operationsAmount,
      })
    );
    transferCount++;
  }

  console.log(`Transaction built with ${transferCount} transfer(s) (expected: 4)`);

  // Get recent blockhash
  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = buyerPublicKey;

  return transaction;
};

// Execute a purchase: send SOL distributed to 4 wallets
export const buyNFT = async (
  wallet: WalletContextState,
  params: BuyNFTParams,
  onProgress?: (step: string) => void
): Promise<TransferResult> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  onProgress?.('Building transaction...');

  const totalLamports = solToLamports(params.priceInSol);

  // Check buyer balance
  const balance = await connection.getBalance(wallet.publicKey);
  if (balance < totalLamports + 10000) {
    throw new Error(`Insufficient balance. You need at least ${params.priceInSol} SOL plus gas fees.`);
  }

  // Build distribution transaction
  const transaction = await buildDistributionTransaction(
    wallet.publicKey,
    params.priceInSol,
    params.sellerWallet
  );

  onProgress?.('Please confirm the transaction in your wallet...');

  // Sign and send
  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  onProgress?.('Confirming transaction...');

  // Confirm
  await connection.confirmTransaction(signature, 'confirmed');

  // Calculate breakdown for display
  const breakdown = {
    seller: Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100)) / LAMPORTS_PER_SOL,
    grants: Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100)) / LAMPORTS_PER_SOL,
    treasury: Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100)) / LAMPORTS_PER_SOL,
    operations: (totalLamports - Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100)) - Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100)) - Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100))) / LAMPORTS_PER_SOL,
  };

  // Send $MAYBEART token rewards (non-blocking)
  onProgress?.('Sending $MAYBEART token rewards...');
  let tokenRewards: TokenRewardResult | null = null;
  try {
    tokenRewards = await requestPurchaseRewards(
      wallet.publicKey!.toBase58(),
      params.sellerWallet,
      params.priceInSol,
      params.nftMintAddress,
      signature
    );
  } catch (rewardErr) {
    console.warn('[TOKEN-REWARD] Failed (non-blocking):', rewardErr);
  }

  return { signature, breakdown, tokenRewards };
};

/**
 * Mint NFT and then pay the seller - buyer pays minting fee + artwork price
 * Flow: 1) Mint NFT on Solana (buyer pays gas) → 2) Distribute payment to seller + platform wallets
 */
export const mintAndBuyNFT = async (
  wallet: WalletContextState,
  params: MintAndBuyParams,
  onProgress?: (step: string) => void
): Promise<MintAndBuyResult> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  const totalLamports = solToLamports(params.priceInSol);

  // Check buyer balance (price + estimated minting cost ~0.02 SOL + gas)
  const estimatedMintCost = solToLamports(0.03); // ~0.02 SOL for mint + buffer
  const balance = await connection.getBalance(wallet.publicKey);
  if (balance < totalLamports + estimatedMintCost) {
    throw new Error(`Insufficient balance. You need at least ${params.priceInSol} SOL plus ~0.03 SOL for minting fees.`);
  }

  // Step 1: Mint the NFT on Solana using buyer's wallet
  onProgress?.('Minting NFT on Solana...');

  const { createAndMintNFT } = await import('./nft');

  // Fetch image as File for minting
  onProgress?.('Preparing artwork for minting...');
  const imageResponse = await fetch(params.nftImageUrl);
  const imageBlob = await imageResponse.blob();
  const imageFile = new File([imageBlob], 'artwork.jpg', { type: imageBlob.type || 'image/jpeg' });

  // Fetch audio file if this is a music NFT
  let audioFile: File | undefined;
  if (params.isMusic && params.nftAudioUrl) {
    onProgress?.('Preparing audio for minting...');
    const audioResponse = await fetch(params.nftAudioUrl);
    const audioBlob = await audioResponse.blob();
    audioFile = new File([audioBlob], 'audio.mp3', { type: audioBlob.type || 'audio/mpeg' });
  }

  const mintResult = await createAndMintNFT(
    wallet,
    {
      imageFile,
      name: params.nftTitle,
      description: params.nftDescription,
      category: params.nftCategory,
      type: params.nftType,
      royaltyPercent: params.royaltyPercent,
      audioFile,
      isMusic: params.isMusic,
      musicDetails: params.musicDetails,
    },
    (stepName) => {
      onProgress?.(stepName);
    }
  );

  // Step 2: Distribute payment to seller + platform wallets
  // For physical art (useEscrow=true), seller's portion goes to escrow (treasury)
  onProgress?.('Processing payment...');

  const transaction = await buildDistributionTransaction(
    wallet.publicKey,
    params.priceInSol,
    params.sellerWallet,
    params.useEscrow
  );

  onProgress?.('Please confirm the payment in your wallet...');

  // Sign and send payment
  const signed = await wallet.signTransaction(transaction);
  const paymentSignature = await connection.sendRawTransaction(signed.serialize());

  onProgress?.('Confirming payment...');

  // Confirm payment
  await connection.confirmTransaction(paymentSignature, 'confirmed');

  // Calculate breakdown for display
  const breakdown = {
    seller: Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100)) / LAMPORTS_PER_SOL,
    grants: Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100)) / LAMPORTS_PER_SOL,
    treasury: Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100)) / LAMPORTS_PER_SOL,
    operations: (totalLamports - Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100)) - Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100)) - Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100))) / LAMPORTS_PER_SOL,
  };

  // Log successful purchase
  console.log('\n========== PURCHASE CONFIRMED ==========');
  console.log(`NFT: ${params.nftTitle}`);
  console.log(`Mint: ${mintResult.mintAddress}`);
  console.log(`Payment TX: ${paymentSignature}`);
  console.log(`Explorer: https://explorer.solana.com/tx/${paymentSignature}?cluster=devnet`);
  console.log(`Breakdown: Seller ${breakdown.seller} SOL | Grants ${breakdown.grants} SOL | Treasury ${breakdown.treasury} SOL | Ops ${breakdown.operations} SOL`);
  console.log('=========================================\n');

  // Step 3: Send $MAYBEART token rewards (non-blocking)
  // Buyer gets gift tokens, Artist gets 5% worth tokens
  onProgress?.('Sending $MAYBEART token rewards...');
  let tokenRewards: TokenRewardResult | null = null;
  try {
    tokenRewards = await requestPurchaseRewards(
      wallet.publicKey!.toBase58(),
      params.sellerWallet,
      params.priceInSol,
      undefined,
      paymentSignature
    );
    if (tokenRewards) {
      console.log('[TOKEN-REWARD] Rewards sent successfully');
    }
  } catch (rewardErr) {
    // Token rewards should never fail the purchase
    console.warn('[TOKEN-REWARD] Failed (non-blocking):', rewardErr);
  }

  return {
    paymentSignature,
    mintAddress: mintResult.mintAddress,
    metadataUri: mintResult.metadataUri,
    breakdown,
    tokenRewards,
  };
};

/**
 * Pay for physical NFT - Payment only, no minting.
 * Used when buying physical art. NFT minting happens later after delivery confirmation.
 * Flow: 1) Distribute payment to platform wallets (seller's 75% held in escrow) → 2) Return payment signature
 */
export const payForPhysicalNFT = async (
  wallet: WalletContextState,
  params: {
    priceInSol: number;
    sellerWallet: string;
  },
  onProgress?: (step: string) => void
): Promise<{ paymentSignature: string; breakdown: { seller: number; grants: number; treasury: number; operations: number }; tokenRewards?: TokenRewardResult | null }> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  const totalLamports = solToLamports(params.priceInSol);

  // Check buyer balance (price + gas)
  const balance = await connection.getBalance(wallet.publicKey);
  if (balance < totalLamports + 10000) {
    throw new Error(`Insufficient balance. You need at least ${params.priceInSol} SOL plus gas fees.`);
  }

  // Build payment distribution transaction (useEscrow=true → seller's 75% goes to treasury)
  onProgress?.('Building payment transaction...');

  const transaction = await buildDistributionTransaction(
    wallet.publicKey,
    params.priceInSol,
    params.sellerWallet,
    true // useEscrow for physical art
  );

  onProgress?.('Please confirm the payment in your wallet...');

  // Sign and send payment
  const signed = await wallet.signTransaction(transaction);
  const paymentSignature = await connection.sendRawTransaction(signed.serialize());

  onProgress?.('Confirming payment...');

  // Confirm payment
  await connection.confirmTransaction(paymentSignature, 'confirmed');

  // Calculate breakdown for display
  const breakdown = {
    seller: Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100)) / LAMPORTS_PER_SOL,
    grants: Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100)) / LAMPORTS_PER_SOL,
    treasury: Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100)) / LAMPORTS_PER_SOL,
    operations: (totalLamports - Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100)) - Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100)) - Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100))) / LAMPORTS_PER_SOL,
  };

  console.log('\n========== PHYSICAL ART PAYMENT CONFIRMED ==========');
  console.log(`Payment TX: ${paymentSignature}`);
  console.log(`Seller's 75% (${breakdown.seller} SOL) → Treasury (escrow)`);
  console.log(`Explorer: https://explorer.solana.com/tx/${paymentSignature}?cluster=devnet`);
  console.log('=====================================================\n');

  // Send $MAYBEART token rewards (non-blocking)
  onProgress?.('Sending $MAYBEART token rewards...');
  let tokenRewards: TokenRewardResult | null = null;
  try {
    tokenRewards = await requestPurchaseRewards(
      wallet.publicKey!.toBase58(),
      params.sellerWallet,
      params.priceInSol,
      undefined,
      paymentSignature
    );
  } catch (rewardErr) {
    console.warn('[TOKEN-REWARD] Failed (non-blocking):', rewardErr);
  }

  return { paymentSignature, breakdown, tokenRewards };
};

/**
 * Claim auction NFT - Mint only (no payment distribution).
 * Used by auction winners who already paid via escrow.
 * Flow: 1) Mint NFT on Solana (winner pays ~0.02 SOL gas) → 2) Return mint data
 */
export const claimAuctionNFT = async (
  wallet: WalletContextState,
  params: {
    nftTitle: string;
    nftDescription: string;
    nftCategory: string;
    nftType: 'digital' | 'physical';
    nftImageUrl: string;
    royaltyPercent: number;
    nftAudioUrl?: string;
    isMusic?: boolean;
    musicDetails?: { genre?: string; duration?: number; bpm?: number };
  },
  onProgress?: (step: string) => void
): Promise<{ mintAddress: string; metadataUri: string; imageUri: string; audioUri?: string }> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  // Check buyer has enough for minting gas (~0.02 SOL)
  const estimatedMintCost = solToLamports(0.03);
  const balance = await connection.getBalance(wallet.publicKey);
  if (balance < estimatedMintCost) {
    throw new Error('Insufficient balance. You need ~0.03 SOL for minting fees.');
  }

  // Step 1: Fetch image
  onProgress?.('Preparing artwork for minting...');
  const imageResponse = await fetch(params.nftImageUrl);
  const imageBlob = await imageResponse.blob();
  const imageFile = new File([imageBlob], 'artwork.jpg', { type: imageBlob.type || 'image/jpeg' });

  // Fetch audio file if music NFT
  let audioFile: File | undefined;
  if (params.isMusic && params.nftAudioUrl) {
    onProgress?.('Preparing audio for minting...');
    const audioResponse = await fetch(params.nftAudioUrl);
    const audioBlob = await audioResponse.blob();
    audioFile = new File([audioBlob], 'audio.mp3', { type: audioBlob.type || 'audio/mpeg' });
  }

  // Step 2: Mint the NFT on Solana using winner's wallet (no payment)
  onProgress?.('Minting NFT on Solana...');
  const { createAndMintNFT } = await import('./nft');

  const mintResult = await createAndMintNFT(
    wallet,
    {
      imageFile,
      name: params.nftTitle,
      description: params.nftDescription,
      category: params.nftCategory,
      type: params.nftType,
      royaltyPercent: params.royaltyPercent,
      audioFile,
      isMusic: params.isMusic,
      musicDetails: params.musicDetails,
    },
    (stepName) => {
      onProgress?.(stepName);
    }
  );

  console.log('\n========== AUCTION NFT CLAIMED ==========');
  console.log(`NFT: ${params.nftTitle}`);
  console.log(`Mint: ${mintResult.mintAddress}`);
  console.log(`Winner: ${wallet.publicKey.toBase58()}`);
  if ((mintResult as any).audioUri) console.log(`Audio: ${(mintResult as any).audioUri}`);
  console.log('==========================================\n');

  return {
    mintAddress: mintResult.mintAddress,
    metadataUri: mintResult.metadataUri,
    imageUri: (mintResult as any).imageUri || '',
    audioUri: (mintResult as any).audioUri,
  };
};

// Get wallet SOL balance
export const getWalletBalance = async (walletAddress: string): Promise<number> => {
  const balance = await connection.getBalance(new PublicKey(walletAddress));
  return balance / LAMPORTS_PER_SOL;
};

// Transfer NFT token from seller to buyer (after payment)
export const transferNFTToken = async (
  wallet: WalletContextState,
  mintAddress: string,
  toAddress: string
): Promise<string> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  // For Metaplex NFTs, we use the transfer method
  // This is a simplified version - in production, use Metaplex SDK
  const { Metaplex, walletAdapterIdentity } = await import('@metaplex-foundation/js');

  const metaplex = Metaplex.make(connection).use(walletAdapterIdentity(wallet));

  const nft = await metaplex.nfts().findByMint({
    mintAddress: new PublicKey(mintAddress),
  });

  const { response } = await metaplex.nfts().transfer({
    nftOrSft: nft,
    toOwner: new PublicKey(toAddress),
  });

  return response.signature;
};
