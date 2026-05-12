/**
 * Token Reward Service - Send $MAYBEART tokens as rewards
 *
 * This service handles:
 * - Sending gift tokens to buyers after NFT purchase
 * - Sending 5% worth tokens to artists after sale
 *
 * The Operations wallet holds the token supply and sends rewards.
 * Requires OPERATIONS_WALLET_SECRET_KEY in .env
 */

const {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
} = require('@solana/web3.js')

const {
  getOrCreateAssociatedTokenAccount,
  createTransferInstruction,
  TOKEN_PROGRAM_ID,
  getAccount,
} = require('@solana/spl-token')

const bs58 = require('bs58')
const { getConnection } = require('./solanaService')

// Token reward config
const TOKEN_REWARDS = {
  BUYER_GIFT_AMOUNT: 50,      // 50 $MAYBEART tokens gifted to every buyer
  ARTIST_REWARD_PERCENT: 5,   // 5% of sale value in tokens
  TOKEN_PRICE_SOL: 0.002,     // 1 token = 0.002 SOL (for SOL → token conversion)
  DECIMALS: 9,                // Token decimals (same as SOL)
}

/**
 * Get the Operations wallet keypair (token authority)
 * This wallet holds the $MAYBEART token supply
 */
const getOperationsKeypair = () => {
  const secretKey = process.env.OPERATIONS_WALLET_SECRET_KEY
  if (!secretKey) {
    throw new Error('OPERATIONS_WALLET_SECRET_KEY not configured in .env')
  }

  try {
    if (secretKey.startsWith('[')) {
      const keyArray = JSON.parse(secretKey)
      return Keypair.fromSecretKey(Uint8Array.from(keyArray))
    } else {
      const decoded = bs58.decode(secretKey)
      return Keypair.fromSecretKey(decoded)
    }
  } catch (error) {
    throw new Error(`Invalid OPERATIONS_WALLET_SECRET_KEY: ${error.message}`)
  }
}

/**
 * Get token mint public key from env
 */
const getTokenMint = () => {
  const mintAddress = process.env.TOKEN_MINT_ADDRESS
  if (!mintAddress || mintAddress === 'your_token_mint_address') {
    throw new Error('TOKEN_MINT_ADDRESS not configured. Run scripts/create-devnet-token.js first.')
  }
  return new PublicKey(mintAddress)
}

/**
 * Send $MAYBEART tokens from Operations wallet to a recipient
 *
 * @param {string} recipientAddress - Recipient's Solana wallet address
 * @param {number} tokenAmount - Number of tokens to send (human-readable, e.g. 50)
 * @param {string} reason - Reason for the transfer (for logging)
 * @returns {Promise<Object>} - Transaction result
 */
const sendTokenReward = async (recipientAddress, tokenAmount, reason = '') => {
  const connection = getConnection()
  const operationsKeypair = getOperationsKeypair()
  const tokenMint = getTokenMint()
  const decimals = TOKEN_REWARDS.DECIMALS

  const recipientPubkey = new PublicKey(recipientAddress)

  console.log('')
  console.log(`[TOKEN-REWARD] ── Sending ${tokenAmount} $MAYBEART ──`)
  console.log(`[TOKEN-REWARD] To: ${recipientAddress}`)
  console.log(`[TOKEN-REWARD] Reason: ${reason}`)

  // Get or create the Operations wallet's token account (source)
  const sourceTokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    operationsKeypair,
    tokenMint,
    operationsKeypair.publicKey
  )

  // Check Operations wallet has enough tokens
  const sourceBalance = Number(sourceTokenAccount.amount) / Math.pow(10, decimals)
  if (sourceBalance < tokenAmount) {
    throw new Error(
      `Operations wallet insufficient token balance. Has: ${sourceBalance}, Needs: ${tokenAmount}`
    )
  }

  // Get or create the recipient's token account (destination)
  // operationsKeypair pays for ATA creation if needed (~0.002 SOL)
  const destinationTokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    operationsKeypair,  // payer for ATA creation
    tokenMint,
    recipientPubkey
  )

  // Build transfer instruction
  const transferAmount = BigInt(Math.floor(tokenAmount * Math.pow(10, decimals)))

  const transaction = new Transaction().add(
    createTransferInstruction(
      sourceTokenAccount.address,
      destinationTokenAccount.address,
      operationsKeypair.publicKey,
      transferAmount,
      [],
      TOKEN_PROGRAM_ID
    )
  )

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash()
  transaction.recentBlockhash = blockhash
  transaction.lastValidBlockHeight = lastValidBlockHeight
  transaction.feePayer = operationsKeypair.publicKey

  // Sign and send
  transaction.sign(operationsKeypair)
  const signature = await connection.sendRawTransaction(transaction.serialize())
  await connection.confirmTransaction(signature, 'confirmed')

  console.log(`[TOKEN-REWARD] SUCCESS! TX: ${signature.substring(0, 30)}...`)
  console.log(`[TOKEN-REWARD] Explorer: https://explorer.solana.com/tx/${signature}?cluster=devnet`)
  console.log('')

  return {
    success: true,
    signature,
    tokenAmount,
    recipient: recipientAddress,
    reason,
  }
}

/**
 * Send buyer gift tokens after NFT purchase
 * Buyer gets a fixed amount of $MAYBEART tokens as a loyalty reward
 *
 * @param {string} buyerWallet - Buyer's wallet address
 * @returns {Promise<Object>} - Transaction result
 */
const sendBuyerGiftTokens = async (buyerWallet) => {
  return sendTokenReward(
    buyerWallet,
    TOKEN_REWARDS.BUYER_GIFT_AMOUNT,
    'BUYER_GIFT - NFT purchase reward'
  )
}

/**
 * Send artist reward tokens after sale
 * Artist gets 5% of sale value converted to $MAYBEART tokens
 *
 * @param {string} artistWallet - Artist's wallet address
 * @param {number} salePriceSol - Sale price in SOL
 * @returns {Promise<Object>} - Transaction result
 */
const sendArtistRewardTokens = async (artistWallet, salePriceSol) => {
  // Calculate 5% of sale in SOL, then convert to tokens
  const rewardSolValue = salePriceSol * (TOKEN_REWARDS.ARTIST_REWARD_PERCENT / 100)
  const tokenAmount = Math.floor(rewardSolValue / TOKEN_REWARDS.TOKEN_PRICE_SOL)

  if (tokenAmount <= 0) {
    console.log('[TOKEN-REWARD] Artist reward too small, skipping')
    return { success: true, tokenAmount: 0, skipped: true }
  }

  return sendTokenReward(
    artistWallet,
    tokenAmount,
    `ARTIST_REWARD - 5% of ${salePriceSol} SOL sale (${tokenAmount} tokens)`
  )
}

/**
 * Send both buyer and artist rewards after an NFT sale
 * This is the main function called after a successful purchase
 *
 * @param {string} buyerWallet - Buyer's wallet address
 * @param {string} artistWallet - Artist/seller's wallet address
 * @param {number} salePriceSol - Sale price in SOL
 * @returns {Promise<Object>} - Results of both transfers
 */
const sendPurchaseRewards = async (buyerWallet, artistWallet, salePriceSol) => {
  const results = {
    buyerReward: null,
    artistReward: null,
    errors: [],
  }

  console.log('')
  console.log('╔═══════════════════════════════════════════════╗')
  console.log('║   $MAYBEART TOKEN REWARDS - NFT PURCHASE      ║')
  console.log('╠═══════════════════════════════════════════════╣')
  console.log(`║   Sale Price:  ${salePriceSol} SOL`)
  console.log(`║   Buyer Gift:  ${TOKEN_REWARDS.BUYER_GIFT_AMOUNT} $MAYBEART`)

  const artistTokens = Math.floor(
    (salePriceSol * TOKEN_REWARDS.ARTIST_REWARD_PERCENT / 100) / TOKEN_REWARDS.TOKEN_PRICE_SOL
  )
  console.log(`║   Artist 5%:   ${artistTokens} $MAYBEART`)
  console.log('╚═══════════════════════════════════════════════╝')

  // Send buyer gift tokens
  try {
    results.buyerReward = await sendBuyerGiftTokens(buyerWallet)
  } catch (err) {
    results.errors.push(`Buyer reward failed: ${err.message}`)
    console.error(`[TOKEN-REWARD] FAILED: Buyer gift - ${err.message}`)
  }

  // Send artist reward tokens
  try {
    results.artistReward = await sendArtistRewardTokens(artistWallet, salePriceSol)
  } catch (err) {
    results.errors.push(`Artist reward failed: ${err.message}`)
    console.error(`[TOKEN-REWARD] FAILED: Artist reward - ${err.message}`)
  }

  return results
}

/**
 * Get token balance for any wallet
 *
 * @param {string} walletAddress - Wallet to check
 * @returns {Promise<number>} - Token balance (human-readable)
 */
const getTokenBalanceForWallet = async (walletAddress) => {
  try {
    const connection = getConnection()
    const tokenMint = getTokenMint()
    const walletPubkey = new PublicKey(walletAddress)

    const { getAssociatedTokenAddress } = require('@solana/spl-token')
    const ata = await getAssociatedTokenAddress(tokenMint, walletPubkey)
    const account = await getAccount(connection, ata)

    return Number(account.amount) / Math.pow(10, TOKEN_REWARDS.DECIMALS)
  } catch {
    return 0
  }
}

module.exports = {
  TOKEN_REWARDS,
  sendTokenReward,
  sendBuyerGiftTokens,
  sendArtistRewardTokens,
  sendPurchaseRewards,
  getTokenBalanceForWallet,
  getOperationsKeypair,
  getTokenMint,
}
