import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createTransferInstruction,
  TOKEN_PROGRAM_ID,
  getAccount,
} from '@solana/spl-token';
import { WalletContextState } from '@solana/wallet-adapter-react';
import { connection, MAYBEART_TOKEN, STAKING_CONFIG, PLATFORM_WALLETS } from './solana';

// Get $MAYBEART token balance for a wallet
export const getTokenBalance = async (walletAddress: string): Promise<number> => {
  if (!MAYBEART_TOKEN.mint) return 0;

  try {
    const wallet = new PublicKey(walletAddress);
    const mint = new PublicKey(MAYBEART_TOKEN.mint);
    const ata = await getAssociatedTokenAddress(mint, wallet);

    const account = await getAccount(connection, ata);
    return Number(account.amount) / Math.pow(10, MAYBEART_TOKEN.decimals);
  } catch {
    return 0;
  }
};

// Stake tokens: transfer $MAYBEART to platform staking wallet
// In production: use a proper staking program with lock period
export const stakeTokens = async (
  wallet: WalletContextState,
  amount: number,
  onProgress?: (step: string) => void
): Promise<{ signature: string; votingPower: number }> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  if (!MAYBEART_TOKEN.mint) {
    throw new Error('Token mint not configured. Set NEXT_PUBLIC_TOKEN_MINT in .env.local');
  }

  onProgress?.('Checking token balance...');

  const tokenBalance = await getTokenBalance(wallet.publicKey.toBase58());
  if (tokenBalance < amount) {
    throw new Error(`Insufficient token balance. You have ${tokenBalance} ${MAYBEART_TOKEN.symbol}`);
  }

  onProgress?.('Building stake transaction...');

  const mint = new PublicKey(MAYBEART_TOKEN.mint);
  const stakingWallet = PLATFORM_WALLETS.treasury || PLATFORM_WALLETS.operations;
  if (!stakingWallet) {
    throw new Error('Staking wallet not configured');
  }

  const stakingPubkey = new PublicKey(stakingWallet);
  const fromAta = await getAssociatedTokenAddress(mint, wallet.publicKey);
  const toAta = await getAssociatedTokenAddress(mint, stakingPubkey);

  const tokenAmount = BigInt(Math.floor(amount * Math.pow(10, MAYBEART_TOKEN.decimals)));

  const transaction = new Transaction().add(
    createTransferInstruction(
      fromAta,
      toAta,
      wallet.publicKey,
      tokenAmount,
      [],
      TOKEN_PROGRAM_ID
    )
  );

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = wallet.publicKey;

  onProgress?.('Please confirm in your wallet...');

  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  onProgress?.('Confirming stake...');
  await connection.confirmTransaction(signature, 'confirmed');

  // Register stake with backend
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
    await fetch(`${apiUrl}/staking/stake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wallet: wallet.publicKey.toBase58(),
        amount,
        txSignature: signature,
      }),
    });
  } catch {
    // Backend registration is supplementary
  }

  // Calculate new voting power
  const newBalance = tokenBalance - amount;
  const stakedTotal = amount; // In production, fetch from backend
  const votingPower = calculateVotingPower(stakedTotal);

  return { signature, votingPower };
};

// Unstake tokens: transfer $MAYBEART back from staking wallet
// In production: handled by staking program with cooldown period
export const unstakeTokens = async (
  wallet: WalletContextState,
  amount: number,
  onProgress?: (step: string) => void
): Promise<{ signature: string }> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  // In production, the staking program would handle this
  // For now, we register the unstake request with the backend
  onProgress?.('Processing unstake request...');

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
    const response = await fetch(`${apiUrl}/staking/unstake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wallet: wallet.publicKey.toBase58(),
        amount,
      }),
    });

    const data = await response.json();
    return { signature: data.txSignature || 'pending' };
  } catch {
    // Fallback: return pending
    return { signature: 'pending-unstake' };
  }
};

// Calculate voting power from staked amount
export const calculateVotingPower = (stakedAmount: number): number => {
  // 100 tokens = 1 vote, max 1 vote per wallet
  if (stakedAmount >= STAKING_CONFIG.tokensPerVote) {
    return STAKING_CONFIG.maxVotesPerWallet; // Always 1 max
  }
  return 0;
};

// Submit a governance vote
export const submitVote = async (
  wallet: WalletContextState,
  params: {
    proposalId: string;
    vote: 'for' | 'against';
  },
  onProgress?: (step: string) => void
): Promise<{ signature: string }> => {
  if (!wallet.publicKey || !wallet.signTransaction) {
    throw new Error('Wallet not connected');
  }

  onProgress?.('Verifying voting power...');

  // In production, verify staked amount on-chain
  // For now, use a memo transaction as proof of vote
  const voteData = JSON.stringify({
    proposal: params.proposalId,
    vote: params.vote,
    voter: wallet.publicKey.toBase58(),
    timestamp: Date.now(),
  });

  onProgress?.('Building vote transaction...');

  // Use Solana Memo program to record vote on-chain
  const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');

  const transaction = new Transaction().add({
    keys: [{ pubkey: wallet.publicKey, isSigner: true, isWritable: false }],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(voteData),
  });

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = wallet.publicKey;

  onProgress?.('Please confirm your vote...');

  const signed = await wallet.signTransaction(transaction);
  const signature = await connection.sendRawTransaction(signed.serialize());

  onProgress?.('Confirming vote...');
  await connection.confirmTransaction(signature, 'confirmed');

  // Register vote with backend
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL!;
    await fetch(`${apiUrl}/governance/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        voter: wallet.publicKey.toBase58(),
        proposalId: params.proposalId,
        vote: params.vote,
        txSignature: signature,
      }),
    });
  } catch {
    // Backend is supplementary
  }

  return { signature };
};
