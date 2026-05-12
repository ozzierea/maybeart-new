/**
 * Solana Service - NFT Minting on Solana Blockchain using Metaplex
 */

const { Connection, PublicKey, Keypair, Transaction, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js')
const { Metaplex, keypairIdentity, bundlrStorage, walletAdapterIdentity } = require('@metaplex-foundation/js')
const bs58 = require('bs58')

// Get Solana connection
const getConnection = () => {
  const network = process.env.SOLANA_NETWORK || 'devnet'
  const rpcUrl = process.env.SOLANA_RPC_URL ||
    (network === 'mainnet-beta'
      ? 'https://api.mainnet-beta.solana.com'
      : 'https://api.devnet.solana.com')

  return new Connection(rpcUrl, 'confirmed')
}

// Get network name
const getNetwork = () => {
  return process.env.SOLANA_NETWORK || 'devnet'
}

/**
 * Initialize Metaplex with server keypair (for server-side operations)
 * Note: For user minting, we use client-side signing
 */
const getMetaplex = () => {
  const connection = getConnection()

  // Check if we have a platform keypair for server operations
  const platformSecretKey = process.env.PLATFORM_WALLET_SECRET_KEY

  if (platformSecretKey) {
    try {
      const secretKeyArray = JSON.parse(platformSecretKey)
      const keypair = Keypair.fromSecretKey(Uint8Array.from(secretKeyArray))

      return Metaplex.make(connection)
        .use(keypairIdentity(keypair))
        .use(bundlrStorage({
          address: getNetwork() === 'mainnet-beta'
            ? 'https://node1.bundlr.network'
            : 'https://devnet.bundlr.network',
          providerUrl: getConnection().rpcEndpoint,
          timeout: 60000,
        }))
    } catch (error) {
      console.error('Error initializing Metaplex with keypair:', error)
    }
  }

  // Return Metaplex without identity (for read-only operations)
  return Metaplex.make(connection)
}

/**
 * Create mint transaction for NFT (to be signed by user's wallet)
 * @param {string} creatorWalletAddress - Creator's wallet public key
 * @param {Object} nftData - NFT data including metadata URI
 * @returns {Promise<Object>} - Serialized transaction and mint address
 */
const createMintTransaction = async (creatorWalletAddress, nftData) => {
  try {
    const connection = getConnection()
    const metaplex = getMetaplex()

    const creatorPublicKey = new PublicKey(creatorWalletAddress)

    // Build the NFT creation transaction
    const { nft, response } = await metaplex.nfts().create({
      uri: nftData.metadataUri,
      name: nftData.name,
      symbol: nftData.symbol || 'MBART',
      sellerFeeBasisPoints: nftData.royaltyPercent ? nftData.royaltyPercent * 100 : 500,
      creators: [
        {
          address: creatorPublicKey,
          share: 100,
          verified: true
        }
      ],
      isMutable: true,
      maxSupply: 0, // Unlimited (0) or set specific max supply
    }, { commitment: 'finalized' })

    console.log(`NFT minted successfully!`)
    console.log(`Mint address: ${nft.address.toBase58()}`)
    console.log(`Metadata address: ${nft.metadataAddress.toBase58()}`)

    return {
      success: true,
      mintAddress: nft.address.toBase58(),
      metadataAddress: nft.metadataAddress.toBase58(),
      signature: response.signature,
      explorerUrl: `https://explorer.solana.com/address/${nft.address.toBase58()}?cluster=${getNetwork()}`
    }
  } catch (error) {
    console.error('Error creating mint transaction:', error)
    throw new Error(`Failed to create NFT: ${error.message}`)
  }
}

/**
 * Prepare NFT mint instruction for client-side signing
 * This creates the transaction that the user will sign with their wallet
 * @param {string} creatorWalletAddress - Creator's wallet public key
 * @param {Object} nftData - NFT metadata
 * @returns {Promise<Object>} - Transaction data for client signing
 */
const prepareMintInstruction = async (creatorWalletAddress, nftData) => {
  try {
    const connection = getConnection()
    const metaplex = getMetaplex()

    const creatorPublicKey = new PublicKey(creatorWalletAddress)

    // Use transaction builder to get the transaction without executing
    const transactionBuilder = await metaplex.nfts().builders().create({
      uri: nftData.metadataUri,
      name: nftData.name,
      symbol: nftData.symbol || 'MBART',
      sellerFeeBasisPoints: nftData.royaltyPercent ? nftData.royaltyPercent * 100 : 500,
      creators: [
        {
          address: creatorPublicKey,
          share: 100,
        }
      ],
      isMutable: true,
    })

    // Get the mint address that will be created
    const mintKeypair = transactionBuilder.getSigners()[0]
    const mintAddress = mintKeypair.publicKey.toBase58()

    // Convert to transaction
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash()
    const transaction = transactionBuilder.toTransaction({ blockhash, lastValidBlockHeight })

    // Partially sign with mint keypair (server-side)
    transaction.partialSign(mintKeypair)

    // Serialize transaction for client
    const serializedTransaction = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false
    }).toString('base64')

    return {
      success: true,
      serializedTransaction,
      mintAddress,
      blockhash,
      lastValidBlockHeight,
      network: getNetwork()
    }
  } catch (error) {
    console.error('Error preparing mint instruction:', error)
    throw new Error(`Failed to prepare NFT mint: ${error.message}`)
  }
}

/**
 * Verify NFT exists on-chain
 * @param {string} mintAddress - NFT mint address
 * @returns {Promise<Object>} - NFT data if exists
 */
const verifyNFT = async (mintAddress) => {
  try {
    const metaplex = getMetaplex()
    const mintPublicKey = new PublicKey(mintAddress)

    const nft = await metaplex.nfts().findByMint({ mintAddress: mintPublicKey })

    return {
      exists: true,
      name: nft.name,
      symbol: nft.symbol,
      uri: nft.uri,
      sellerFeeBasisPoints: nft.sellerFeeBasisPoints,
      creators: nft.creators,
      owner: nft.token?.ownerAddress?.toBase58() || null,
      mintAddress: nft.address.toBase58(),
      metadataAddress: nft.metadataAddress.toBase58()
    }
  } catch (error) {
    console.error('Error verifying NFT:', error)
    return {
      exists: false,
      error: error.message
    }
  }
}

/**
 * Get NFT by mint address
 * @param {string} mintAddress - NFT mint address
 * @returns {Promise<Object>} - NFT data
 */
const getNFTByMintAddress = async (mintAddress) => {
  return verifyNFT(mintAddress)
}

/**
 * Transfer NFT to new owner
 * @param {string} mintAddress - NFT mint address
 * @param {string} fromAddress - Current owner address
 * @param {string} toAddress - New owner address
 * @returns {Promise<Object>} - Transaction details
 */
const prepareTransferTransaction = async (mintAddress, fromAddress, toAddress) => {
  try {
    const connection = getConnection()
    const metaplex = getMetaplex()

    const mintPublicKey = new PublicKey(mintAddress)
    const fromPublicKey = new PublicKey(fromAddress)
    const toPublicKey = new PublicKey(toAddress)

    // Get the NFT
    const nft = await metaplex.nfts().findByMint({ mintAddress: mintPublicKey })

    // Build transfer transaction
    const transactionBuilder = await metaplex.nfts().builders().transfer({
      nftOrSft: nft,
      authority: { publicKey: fromPublicKey },
      fromOwner: fromPublicKey,
      toOwner: toPublicKey,
    })

    // Get recent blockhash
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash()
    const transaction = transactionBuilder.toTransaction({ blockhash, lastValidBlockHeight })

    // Serialize for client signing
    const serializedTransaction = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false
    }).toString('base64')

    return {
      success: true,
      serializedTransaction,
      blockhash,
      lastValidBlockHeight,
      network: getNetwork()
    }
  } catch (error) {
    console.error('Error preparing transfer transaction:', error)
    throw new Error(`Failed to prepare NFT transfer: ${error.message}`)
  }
}

/**
 * Get wallet SOL balance
 * @param {string} walletAddress - Wallet public key
 * @returns {Promise<number>} - Balance in SOL
 */
const getWalletBalance = async (walletAddress) => {
  try {
    const connection = getConnection()
    const publicKey = new PublicKey(walletAddress)
    const balance = await connection.getBalance(publicKey)
    return balance / LAMPORTS_PER_SOL
  } catch (error) {
    console.error('Error getting wallet balance:', error)
    throw new Error(`Failed to get wallet balance: ${error.message}`)
  }
}

/**
 * Airdrop SOL on devnet (for testing)
 * @param {string} walletAddress - Wallet to receive SOL
 * @param {number} amount - Amount in SOL (max 2)
 * @returns {Promise<Object>} - Transaction signature
 */
const requestAirdrop = async (walletAddress, amount = 1) => {
  if (getNetwork() !== 'devnet') {
    throw new Error('Airdrop only available on devnet')
  }

  try {
    const connection = getConnection()
    const publicKey = new PublicKey(walletAddress)

    const signature = await connection.requestAirdrop(
      publicKey,
      Math.min(amount, 2) * LAMPORTS_PER_SOL
    )

    await connection.confirmTransaction(signature, 'confirmed')

    return {
      success: true,
      signature,
      amount: Math.min(amount, 2)
    }
  } catch (error) {
    console.error('Error requesting airdrop:', error)
    throw new Error(`Airdrop failed: ${error.message}`)
  }
}

/**
 * Confirm transaction
 * @param {string} signature - Transaction signature
 * @returns {Promise<boolean>} - Confirmation status
 */
const confirmTransaction = async (signature) => {
  try {
    const connection = getConnection()
    const result = await connection.confirmTransaction(signature, 'confirmed')
    return !result.value.err
  } catch (error) {
    console.error('Error confirming transaction:', error)
    return false
  }
}

// ============================
// ESCROW / SETTLEMENT FUNCTIONS
// ============================

/**
 * Get the escrow/treasury keypair for server-side transactions
 * This wallet receives bids and sends settlements/refunds
 */
const getEscrowKeypair = () => {
  const secretKey = process.env.ESCROW_WALLET_SECRET_KEY
  if (!secretKey) {
    throw new Error('ESCROW_WALLET_SECRET_KEY not configured in .env')
  }

  try {
    // Support both JSON array format and base58 format
    if (secretKey.startsWith('[')) {
      const keyArray = JSON.parse(secretKey)
      return Keypair.fromSecretKey(Uint8Array.from(keyArray))
    } else {
      const decoded = bs58.decode(secretKey)
      return Keypair.fromSecretKey(decoded)
    }
  } catch (error) {
    throw new Error(`Invalid ESCROW_WALLET_SECRET_KEY: ${error.message}`)
  }
}

/**
 * Get escrow wallet public key
 */
const getEscrowPublicKey = () => {
  try {
    const keypair = getEscrowKeypair()
    return keypair.publicKey.toBase58()
  } catch {
    return process.env.TREASURY_WALLET || null
  }
}

/**
 * Send SOL from escrow wallet to a recipient
 * Used for: refunds to losing bidders, settlement to seller, order escrow release
 * @param {string} recipientAddress - Recipient wallet address
 * @param {number} amountSol - Amount in SOL
 * @param {string} memo - Description for logging
 * @returns {Promise<Object>} - Transaction result
 */
const sendSolFromEscrow = async (recipientAddress, amountSol, memo = '') => {
  console.log(`[ESCROW] Starting transfer: ${amountSol} SOL → ${recipientAddress.substring(0, 20)}... | ${memo}`)

  const connection = getConnection()
  const escrowKeypair = getEscrowKeypair()

  let recipientPublicKey
  try {
    recipientPublicKey = new PublicKey(recipientAddress)
  } catch (err) {
    throw new Error(`Invalid recipient address "${recipientAddress}": ${err.message}`)
  }

  if (!amountSol || amountSol <= 0) {
    throw new Error(`Invalid amount: ${amountSol} SOL`)
  }

  const lamports = Math.round(amountSol * LAMPORTS_PER_SOL)

  // Check escrow balance
  const balance = await connection.getBalance(escrowKeypair.publicKey)
  console.log(`[ESCROW] Escrow balance: ${balance / LAMPORTS_PER_SOL} SOL | Need: ${amountSol} SOL + fee`)
  if (balance < lamports + 10000) { // 10000 lamports buffer for tx fee
    throw new Error(`Escrow wallet insufficient balance. Has: ${balance / LAMPORTS_PER_SOL} SOL, Needs: ${amountSol} SOL`)
  }

  const transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: escrowKeypair.publicKey,
      toPubkey: recipientPublicKey,
      lamports,
    })
  )

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed')
  transaction.recentBlockhash = blockhash
  transaction.lastValidBlockHeight = lastValidBlockHeight
  transaction.feePayer = escrowKeypair.publicKey

  transaction.sign(escrowKeypair)

  const signature = await connection.sendRawTransaction(transaction.serialize(), {
    skipPreflight: false,
    preflightCommitment: 'confirmed',
    maxRetries: 5,
  })
  console.log(`[ESCROW] Transaction sent: ${signature}`)

  // Use modern blockhash-based confirmation (the old string-only API is deprecated in @solana/web3.js v1.73+)
  const confirmation = await connection.confirmTransaction(
    { signature, blockhash, lastValidBlockHeight },
    'confirmed'
  )

  if (confirmation.value.err) {
    throw new Error(`Transaction failed on-chain: ${JSON.stringify(confirmation.value.err)}`)
  }

  console.log(`[ESCROW] CONFIRMED: ${amountSol} SOL → ${recipientAddress.substring(0, 20)}... | ${memo} | tx: ${signature}`)

  return {
    success: true,
    signature,
    amount: amountSol,
    recipient: recipientAddress,
  }
}

/**
 * Settle auction - distribute winning bid to seller and platform wallets
 * @param {number} winningBidSol - Winning bid amount
 * @param {string} sellerWallet - Seller's wallet address
 * @returns {Promise<Object>} - Settlement results
 */
const settleAuction = async (winningBidSol, sellerWallet) => {
  const results = {
    seller: null,
    grants: null,
    operations: null,
    errors: [],
  }

  // Fee distribution: 75% seller, 10% grants, 5% treasury (stays), 10% operations
  // Use parseFloat + toFixed to avoid floating point precision issues (e.g. 0.30000000000000004)
  const sellerAmount = parseFloat((winningBidSol * 0.75).toFixed(6))
  const grantsAmount = parseFloat((winningBidSol * 0.10).toFixed(6))
  const operationsAmount = parseFloat((winningBidSol * 0.10).toFixed(6))
  const treasuryAmount = parseFloat((winningBidSol * 0.05).toFixed(6))
  // 5% stays in treasury/escrow

  console.log('')
  console.log('[ESCROW] ── Settlement Starting ──')
  console.log(`[ESCROW] Total: ${parseFloat(winningBidSol.toFixed(6))} SOL`)
  console.log(`[ESCROW] Seller (75%): ${sellerAmount} SOL → ${sellerWallet.substring(0, 20)}...`)
  console.log(`[ESCROW] Grants (10%): ${grantsAmount} SOL`)
  console.log(`[ESCROW] Operations (10%): ${operationsAmount} SOL`)
  console.log(`[ESCROW] Treasury (5%): ${treasuryAmount} SOL (stays in escrow)`)

  // Send to seller
  try {
    results.seller = await sendSolFromEscrow(sellerWallet, sellerAmount, 'SELLER PAYMENT')
  } catch (err) {
    results.errors.push(`Seller payment failed: ${err.message}`)
    console.error(`[ESCROW] FAILED: Seller payment - ${err.message}`)
  }

  // Send to grants wallet
  const grantsWallet = process.env.GRANTS_WALLET
  if (grantsWallet && grantsAmount > 0) {
    try {
      results.grants = await sendSolFromEscrow(grantsWallet, grantsAmount, 'GRANTS FUND')
    } catch (err) {
      results.errors.push(`Grants payment failed: ${err.message}`)
      console.error(`[ESCROW] FAILED: Grants payment - ${err.message}`)
    }
  }

  // Send to operations wallet
  const operationsWallet = process.env.OPERATIONS_WALLET
  if (operationsWallet && operationsAmount > 0) {
    try {
      results.operations = await sendSolFromEscrow(operationsWallet, operationsAmount, 'OPERATIONS')
    } catch (err) {
      results.errors.push(`Operations payment failed: ${err.message}`)
      console.error(`[ESCROW] FAILED: Operations payment - ${err.message}`)
    }
  }

  console.log(`[ESCROW] ── Settlement ${results.errors.length === 0 ? 'COMPLETE' : 'PARTIAL'} ──`)
  console.log('')

  return results
}

/**
 * Refund a bidder from escrow
 * @param {string} bidderWallet - Bidder's wallet address
 * @param {number} amountSol - Amount to refund
 * @returns {Promise<Object>} - Refund result
 */
const refundBidder = async (bidderWallet, amountSol) => {
  return sendSolFromEscrow(bidderWallet, amountSol, 'BID REFUND')
}

/**
 * Send grant payout SOL to the winner's wallet
 * @param {string} winnerWallet - Winner's Solana wallet address
 * @param {number} amountSol - Grant amount in SOL
 * @param {string} roundTitle - Grant round title for logging
 * @returns {Promise<Object>} - Payout result
 */
const sendGrantPayout = async (winnerWallet, amountSol, roundTitle = '') => {
  console.log('')
  console.log('[GRANT] ── Grant Payout Starting ──')
  console.log(`[GRANT] Winner: ${winnerWallet.substring(0, 20)}...`)
  console.log(`[GRANT] Amount: ${amountSol} SOL`)
  console.log(`[GRANT] Round: ${roundTitle}`)

  const result = await sendSolFromEscrow(winnerWallet, amountSol, `GRANT PAYOUT - ${roundTitle}`)

  console.log(`[GRANT] ── Grant Payout ${result.success ? 'COMPLETE' : 'FAILED'} ──`)
  console.log('')

  return result
}

module.exports = {
  getConnection,
  getNetwork,
  getMetaplex,
  createMintTransaction,
  prepareMintInstruction,
  verifyNFT,
  getNFTByMintAddress,
  prepareTransferTransaction,
  getWalletBalance,
  requestAirdrop,
  confirmTransaction,
  // Escrow functions
  getEscrowKeypair,
  getEscrowPublicKey,
  sendSolFromEscrow,
  settleAuction,
  refundBidder,
  sendGrantPayout,
}
