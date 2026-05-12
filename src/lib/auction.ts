import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
} from '@solana/web3.js';
import { WalletContextState } from '@solana/wallet-adapter-react';
import { connection, solToLamports, lamportsToSol, PLATFORM_WALLETS, FEE_DISTRIBUTION } from './solana';

// Place a bid by transferring SOL to the platform escrow wallet
// In production, this would use a proper escrow program (Anchor/Solana program)
// For now, bids are tracked on backend and SOL is held in treasury
export const placeBid = async (
  wallet: WalletContextState,
  params: {
    auctionId: string;
    bidAmountSol: number;
  },
  onProgress?: (step: string) => void
): Promise<{ signature: string }> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  onProgress?.('Checking balance...');

  const lamports = solToLamports(params.bidAmountSol);
  const balance = await connection.getBalance(wallet.publicKey);

  if (balance < lamports + 10000) {
    throw new Error(`Insufficient balance. You need at least ${params.bidAmountSol} SOL.`);
  }

  onProgress?.('Building transaction...');

  // Transfer bid amount to escrow wallet (treasury)
  // Backend has the private key to auto-settle/refund when auction ends
  const escrowWallet = PLATFORM_WALLETS.treasury;
  if (!escrowWallet) {
    throw new Error('Escrow wallet not configured. Set NEXT_PUBLIC_TREASURY_WALLET in .env.local');
  }

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey: new PublicKey(escrowWallet),
      lamports,
    })
  );

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = wallet.publicKey;

  onProgress?.('Please confirm in your wallet...');

  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  onProgress?.('Confirming transaction...');
  await connection.confirmTransaction(signature, 'confirmed');

  // Register bid with backend
  onProgress?.('Registering bid...');
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
    const token = localStorage.getItem('maybeart_token') || '';
    const res = await fetch(`${apiUrl}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        auctionId: params.auctionId,
        amount: params.bidAmountSol,
        txSignature: signature,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.warn('[BID] Backend registration warning:', err.message);
    }
  } catch {
    // Backend registration is supplementary; on-chain tx is source of truth
  }

  return { signature };
};

// Settle auction: distribute funds from escrow to 4 wallets
// Called when auction ends and winner is determined
export const settleAuction = async (
  wallet: WalletContextState,
  params: {
    auctionId: string;
    winningBidSol: number;
    sellerWallet: string;
  },
  onProgress?: (step: string) => void
): Promise<{ signature: string }> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  // This would be called by the platform (admin) or automated
  // In production: the escrow program auto-distributes on settlement
  const totalLamports = solToLamports(params.winningBidSol);

  const sellerAmount = Math.floor(totalLamports * (FEE_DISTRIBUTION.seller / 100));
  const grantsAmount = Math.floor(totalLamports * (FEE_DISTRIBUTION.grants / 100));
  const treasuryAmount = Math.floor(totalLamports * (FEE_DISTRIBUTION.treasury / 100));
  const operationsAmount = totalLamports - sellerAmount - grantsAmount - treasuryAmount;

  onProgress?.('Distributing auction proceeds...');

  const transaction = new Transaction();

  // Transfer seller share
  transaction.add(
    SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey: new PublicKey(params.sellerWallet),
      lamports: sellerAmount,
    })
  );

  // Transfer grant fund share
  if (PLATFORM_WALLETS.grants) {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: new PublicKey(PLATFORM_WALLETS.grants),
        lamports: grantsAmount,
      })
    );
  }

  // Transfer treasury share
  if (PLATFORM_WALLETS.treasury) {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: new PublicKey(PLATFORM_WALLETS.treasury),
        lamports: treasuryAmount,
      })
    );
  }

  // Transfer operations share
  if (PLATFORM_WALLETS.operations) {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: new PublicKey(PLATFORM_WALLETS.operations),
        lamports: operationsAmount,
      })
    );
  }

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = wallet.publicKey;

  onProgress?.('Please confirm in your wallet...');

  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  onProgress?.('Confirming settlement...');
  await connection.confirmTransaction(signature, 'confirmed');

  return { signature };
};
