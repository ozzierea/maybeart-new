#!/usr/bin/env node

/**
 * Create $MAYBEART SPL Token on Solana Devnet
 *
 * This script:
 * 1. Creates a new SPL token mint on devnet
 * 2. Creates an Associated Token Account (ATA) for the Operations wallet
 * 3. Mints a large supply of tokens to the Operations wallet
 *
 * Prerequisites:
 *   - OPERATIONS_WALLET_SECRET_KEY must be set in backend/.env (base58 encoded)
 *   - Operations wallet must have ~0.05 SOL for transaction fees
 *
 * Usage:
 *   cd scripts
 *   node create-devnet-token.js
 *
 * After running:
 *   - Copy the TOKEN_MINT_ADDRESS and add to:
 *     - .env.local → NEXT_PUBLIC_TOKEN_MINT_ADDRESS=<address>
 *     - backend/.env → TOKEN_MINT_ADDRESS=<address>
 */

const {
  Connection,
  Keypair,
  clusterApiUrl,
  LAMPORTS_PER_SOL,
} = require('@solana/web3.js')

const {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  getMint,
  getAccount,
} = require('@solana/spl-token')

const bs58 = require('bs58')
const path = require('path')

// Load backend .env
require('dotenv').config({ path: path.join(__dirname, '..', 'backend', '.env') })

const DEVNET_RPC = process.env.SOLANA_RPC_URL || clusterApiUrl('devnet')
const DECIMALS = 9 // Same as SOL (9 decimals)
const INITIAL_SUPPLY = 100_000_000 // 100 million tokens

async function main() {
  console.log('')
  console.log('╔═══════════════════════════════════════════════════╗')
  console.log('║   $MAYBEART Token Creator - Solana Devnet        ║')
  console.log('╚═══════════════════════════════════════════════════╝')
  console.log('')

  // 1. Connect to devnet
  const connection = new Connection(DEVNET_RPC, 'confirmed')
  console.log(`[1/5] Connected to: ${DEVNET_RPC}`)

  // 2. Load Operations wallet keypair
  const secretKey = process.env.OPERATIONS_WALLET_SECRET_KEY
  if (!secretKey) {
    console.error('')
    console.error('ERROR: OPERATIONS_WALLET_SECRET_KEY not found in backend/.env')
    console.error('')
    console.error('To get your Operations wallet secret key:')
    console.error('  1. Open Phantom wallet (the Operations wallet)')
    console.error('  2. Settings → Security & Privacy → Export Private Key')
    console.error('  3. Copy the base58 string')
    console.error('  4. Add to backend/.env:')
    console.error('     OPERATIONS_WALLET_SECRET_KEY=<your-base58-secret-key>')
    console.error('')
    process.exit(1)
  }

  let operationsKeypair
  try {
    if (secretKey.startsWith('[')) {
      const keyArray = JSON.parse(secretKey)
      operationsKeypair = Keypair.fromSecretKey(Uint8Array.from(keyArray))
    } else {
      const decoded = bs58.decode(secretKey)
      operationsKeypair = Keypair.fromSecretKey(decoded)
    }
  } catch (err) {
    console.error('ERROR: Invalid OPERATIONS_WALLET_SECRET_KEY format')
    console.error('Expected: base58 encoded private key (from Phantom export)')
    process.exit(1)
  }

  const operationsAddress = operationsKeypair.publicKey.toBase58()
  console.log(`[2/5] Operations Wallet: ${operationsAddress}`)

  // Verify this matches the expected operations wallet
  const expectedOps = process.env.OPERATIONS_WALLET
  if (expectedOps && expectedOps !== operationsAddress) {
    console.warn('')
    console.warn(`WARNING: Loaded wallet (${operationsAddress})`)
    console.warn(`         does not match OPERATIONS_WALLET (${expectedOps})`)
    console.warn('         Make sure you are using the correct secret key!')
    console.warn('')
  }

  // Check balance
  const balance = await connection.getBalance(operationsKeypair.publicKey)
  console.log(`         Balance: ${balance / LAMPORTS_PER_SOL} SOL`)

  if (balance < 0.05 * LAMPORTS_PER_SOL) {
    console.error('')
    console.error('ERROR: Operations wallet needs at least 0.05 SOL for token creation.')
    console.error('       Get devnet SOL: https://faucet.solana.com/')
    console.error(`       Wallet: ${operationsAddress}`)
    console.error('')
    process.exit(1)
  }

  // 3. Create the SPL Token Mint
  console.log('[3/5] Creating $MAYBEART SPL Token Mint...')

  const mintAddress = await createMint(
    connection,
    operationsKeypair,      // payer
    operationsKeypair.publicKey, // mint authority
    operationsKeypair.publicKey, // freeze authority (can be null)
    DECIMALS                // decimals
  )

  console.log(`       Mint Address: ${mintAddress.toBase58()}`)

  // 4. Create Associated Token Account for Operations wallet
  console.log('[4/5] Creating Token Account for Operations wallet...')

  const operationsTokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    operationsKeypair,          // payer
    mintAddress,                 // mint
    operationsKeypair.publicKey  // owner
  )

  console.log(`       Token Account: ${operationsTokenAccount.address.toBase58()}`)

  // 5. Mint initial supply
  console.log(`[5/5] Minting ${INITIAL_SUPPLY.toLocaleString()} tokens...`)

  const mintAmount = BigInt(INITIAL_SUPPLY) * BigInt(10 ** DECIMALS)

  await mintTo(
    connection,
    operationsKeypair,                // payer
    mintAddress,                       // mint
    operationsTokenAccount.address,    // destination
    operationsKeypair.publicKey,       // mint authority
    mintAmount                         // amount (with decimals)
  )

  // Verify
  const mintInfo = await getMint(connection, mintAddress)
  const accountInfo = await getAccount(connection, operationsTokenAccount.address)

  console.log('')
  console.log('╔═══════════════════════════════════════════════════════════════════╗')
  console.log('║   $MAYBEART TOKEN CREATED SUCCESSFULLY!                          ║')
  console.log('╠═══════════════════════════════════════════════════════════════════╣')
  console.log(`║  Token Mint:     ${mintAddress.toBase58()}  ║`)
  console.log(`║  Decimals:       ${DECIMALS}                                              ║`)
  console.log(`║  Total Supply:   ${INITIAL_SUPPLY.toLocaleString().padEnd(41)}║`)
  console.log(`║  Holder:         ${operationsAddress}  ║`)
  console.log(`║  Token Balance:  ${Number(accountInfo.amount / BigInt(10 ** DECIMALS)).toLocaleString().padEnd(41)}║`)
  console.log('╠═══════════════════════════════════════════════════════════════════╣')
  console.log('║  NEXT STEPS:                                                      ║')
  console.log('║                                                                    ║')
  console.log('║  1. Add to .env.local (frontend):                                 ║')
  console.log(`║     NEXT_PUBLIC_TOKEN_MINT_ADDRESS=${mintAddress.toBase58()}  ║`)
  console.log('║                                                                    ║')
  console.log('║  2. Add to backend/.env:                                           ║')
  console.log(`║     TOKEN_MINT_ADDRESS=${mintAddress.toBase58()}  ║`)
  console.log('║                                                                    ║')
  console.log('║  3. View on Explorer:                                              ║')
  console.log(`║     https://explorer.solana.com/address/${mintAddress.toBase58()}?cluster=devnet  ║`)
  console.log('╚═══════════════════════════════════════════════════════════════════╝')
  console.log('')
}

main().catch((err) => {
  console.error('Fatal error:', err)
  process.exit(1)
})
