const cron = require('node-cron')
const Auction = require('../website/models/Auction')
const NFT = require('../website/models/NFT')
const Bid = require('../website/models/Bid')
const { BID_STATUS } = require('../website/models/Bid')
const { AUCTION_STATUS } = require('../utils/constants')
const { settleAuction, refundBidder, getEscrowPublicKey } = require('./solanaService')

/**
 * Auction Scheduler - Automatically closes expired auctions
 * Handles: settlement (pay seller), refunds (return SOL to losers)
 * Runs every 30 seconds
 */
const startAuctionScheduler = () => {
  // Log escrow wallet on startup
  let escrowWallet = null
  try {
    escrowWallet = getEscrowPublicKey()
    if (escrowWallet) {
      console.log(`[SCHEDULER] Escrow wallet: ${escrowWallet}`)
    }
  } catch {
    // ignore
  }

  if (!escrowWallet) {
    console.log('[SCHEDULER] WARNING: No ESCROW_WALLET_SECRET_KEY - auto settlements/refunds disabled')
    console.log('[SCHEDULER] Add ESCROW_WALLET_SECRET_KEY to .env to enable automatic SOL transfers')
  }

  // Run every 30 seconds
  cron.schedule('*/30 * * * * *', async () => {
    try {
      const now = new Date()

      // Find all active auctions that have passed their endTime
      const expiredAuctions = await Auction.find({
        status: AUCTION_STATUS.ACTIVE,
        endTime: { $lte: now },
      })
        .populate('nft', 'title image')
        .populate('seller', 'displayName walletAddress')
        .populate('highestBidder', 'displayName walletAddress')

      if (expiredAuctions.length === 0) return

      for (const auction of expiredAuctions) {
        try {
          const nftTitle = auction.nft?.title || 'Unknown NFT'
          const sellerName = auction.seller?.displayName || 'Unknown Seller'
          const sellerWallet = auction.seller?.walletAddress || ''
          const hasWinner = auction.currentBid > 0 && auction.highestBidder
          const reserveMet = auction.reservePrice === 0 || auction.currentBid >= auction.reservePrice

          // Get all bids for this auction
          const allBids = await Bid.find({ auction: auction._id })
            .populate('bidder', 'displayName walletAddress')
            .sort({ amount: -1 })

          // Calculate duration for logging
          const durationMs = auction.endTime - auction.startTime
          const durationMins = Math.round(durationMs / 60000)
          const durationDisplay = durationMins < 60
            ? `${durationMins} minutes`
            : durationMins < 1440
              ? `${Math.floor(durationMins / 60)}h ${durationMins % 60}m`
              : `${Math.floor(durationMins / 1440)}d ${Math.floor((durationMins % 1440) / 60)}h`

          if (hasWinner && reserveMet) {
            // ==========================================
            // AUCTION COMPLETED - WE HAVE A WINNER!
            // ==========================================
            const winnerName = auction.highestBidder?.displayName || 'Unknown'
            const winnerWallet = auction.highestBidder?.walletAddress || ''

            auction.status = AUCTION_STATUS.COMPLETED
            auction.winner = auction.highestBidder._id || auction.highestBidder
            auction.winningBid = parseFloat(auction.currentBid.toFixed(6))
            auction.completedAt = now

            // Mark NFT as sold and transfer ownership to winner
            const winnerId = auction.highestBidder._id || auction.highestBidder
            await NFT.findByIdAndUpdate(auction.nft._id || auction.nft, {
              isSold: true,
              isListed: false,
              owner: winnerId,
              $push: {
                transactionHistory: {
                  from: auction.seller._id || auction.seller,
                  to: winnerId,
                  price: auction.currentBid,
                  transactionType: 'sale',
                  transactionDate: now,
                }
              }
            })

            // Mark winning bid
            await Bid.updateMany(
              { auction: auction._id, bidder: auction.highestBidder._id || auction.highestBidder },
              { status: BID_STATUS.WON }
            )

            console.log('')
            console.log('╔═══════════════════════════════════════════════════════════════╗')
            console.log('║  AUCTION COMPLETED - WINNER FOUND!                           ║')
            console.log('╠═══════════════════════════════════════════════════════════════╣')
            console.log(`║  NFT:            ${nftTitle.substring(0, 43).padEnd(43)}║`)
            console.log(`║  Seller:         ${sellerName.substring(0, 43).padEnd(43)}║`)
            console.log(`║  Seller Wallet:  ${sellerWallet.substring(0, 43).padEnd(43)}║`)
            console.log('╠───────────────────────────────────────────────────────────────╣')
            console.log(`║  WINNER:         ${winnerName.substring(0, 43).padEnd(43)}║`)
            console.log(`║  Winner Wallet:  ${winnerWallet.substring(0, 43).padEnd(43)}║`)
            console.log(`║  Winning Bid:    ${(parseFloat(auction.currentBid.toFixed(6)) + ' SOL').padEnd(43)}║`)
            console.log(`║  Duration:       ${durationDisplay.padEnd(43)}║`)
            console.log(`║  Total Bids:     ${String(auction.totalBids).padEnd(43)}║`)
            if (auction.reservePrice > 0) {
              console.log(`║  Reserve Price:  ${(auction.reservePrice + ' SOL - MET').padEnd(43)}║`)
            }

            // AUTO SETTLE: Send SOL to seller and platform wallets
            console.log('╠═══════════════════════════════════════════════════════════════╣')
            console.log('║  SOL SETTLEMENT:                                             ║')
            console.log('╠───────────────────────────────────────────────────────────────╣')

            if (sellerWallet && escrowWallet) {
              const sellerAmt = parseFloat((auction.currentBid * 0.75).toFixed(6))
              const grantsAmt = parseFloat((auction.currentBid * 0.10).toFixed(6))
              const opsAmt = parseFloat((auction.currentBid * 0.10).toFixed(6))
              const treasuryAmt = parseFloat((auction.currentBid * 0.05).toFixed(6))

              console.log(`║  Seller gets 75%:    ${(sellerAmt + ' SOL').padEnd(40)}║`)
              console.log(`║  Grants fund 10%:    ${(grantsAmt + ' SOL').padEnd(40)}║`)
              console.log(`║  Operations 10%:     ${(opsAmt + ' SOL').padEnd(40)}║`)
              console.log(`║  Treasury 5%:        ${(treasuryAmt + ' SOL (stays in escrow)').padEnd(40)}║`)
              console.log('╠───────────────────────────────────────────────────────────────╣')

              try {
                const settlement = await settleAuction(auction.currentBid, sellerWallet)
                if (settlement.errors.length === 0) {
                  console.log('║  Result: ALL PAYMENTS SENT ON-CHAIN!                         ║')
                  if (settlement.seller?.signature) {
                    console.log(`║  Seller tx:  ${settlement.seller.signature.substring(0, 48).padEnd(48)}║`)
                  }
                } else {
                  settlement.errors.forEach(e => {
                    console.log(`║  ERROR: ${e.substring(0, 53).padEnd(53)}║`)
                  })
                }
              } catch (err) {
                console.log(`║  SETTLEMENT FAILED: ${err.message.substring(0, 41).padEnd(41)}║`)
                console.log('║  (SOL remains in escrow - admin can settle manually)         ║')
              }
            } else {
              console.log('║  SKIPPED: No escrow wallet configured                        ║')
              console.log('║  Add ESCROW_WALLET_SECRET_KEY to .env to enable               ║')
            }

            // AUTO REFUND: Refund losing bidders
            const losingBids = allBids.filter(b =>
              b.bidder && (b.bidder._id || b.bidder).toString() !== (auction.highestBidder._id || auction.highestBidder).toString()
            )

            if (losingBids.length > 0) {
              console.log('╠═══════════════════════════════════════════════════════════════╣')
              console.log('║  REFUNDS TO LOSING BIDDERS:                                  ║')
              console.log('╠───────────────────────────────────────────────────────────────╣')

              for (const bid of losingBids) {
                const bName = bid.bidder?.displayName || 'Unknown'
                const bWallet = bid.bidder?.walletAddress || ''

                if (bWallet && escrowWallet) {
                  try {
                    const refund = await refundBidder(bWallet, bid.amount)
                    await Bid.findByIdAndUpdate(bid._id, { status: BID_STATUS.REFUNDED })
                    console.log(`║  OK:   ${bName.substring(0, 12).padEnd(12)} <- ${(bid.amount + ' SOL').padEnd(12)} (refunded)${''.padEnd(8)}║`)
                  } catch (err) {
                    console.log(`║  FAIL: ${bName.substring(0, 12).padEnd(12)} <- ${(bid.amount + ' SOL').padEnd(12)} ${err.message.substring(0, 12)}${''.padEnd(3)}║`)
                  }
                }
              }
            }

            console.log('╚═══════════════════════════════════════════════════════════════╝')
            console.log('')

          } else {
            // ==========================================
            // AUCTION ENDED - NO WINNER (refund everyone)
            // ==========================================
            auction.status = AUCTION_STATUS.ENDED

            // Revert NFT listing type
            await NFT.findByIdAndUpdate(auction.nft._id || auction.nft, {
              listingType: 'fixed',
            })

            const reason = !hasWinner
              ? 'NO BIDS received'
              : `RESERVE NOT MET (need ${auction.reservePrice}, got ${auction.currentBid} SOL)`

            console.log('')
            console.log('╔═══════════════════════════════════════════════════════════════╗')
            console.log('║  AUCTION ENDED - NO SALE                                     ║')
            console.log('╠═══════════════════════════════════════════════════════════════╣')
            console.log(`║  NFT:            ${nftTitle.substring(0, 43).padEnd(43)}║`)
            console.log(`║  Seller:         ${sellerName.substring(0, 43).padEnd(43)}║`)
            console.log(`║  Reason:         ${reason.substring(0, 43).padEnd(43)}║`)
            console.log(`║  Duration:       ${durationDisplay.padEnd(43)}║`)
            console.log(`║  NFT Status:     Returned to seller${''.padEnd(26)}║`)

            // AUTO REFUND: Refund ALL bidders
            if (allBids.length > 0) {
              console.log('╠═══════════════════════════════════════════════════════════════╣')
              console.log('║  REFUNDING ALL BIDDERS (reserve not met):                     ║')
              console.log('╠───────────────────────────────────────────────────────────────╣')

              for (const bid of allBids) {
                const bName = bid.bidder?.displayName || 'Unknown'
                const bWallet = bid.bidder?.walletAddress || ''

                if (bWallet && escrowWallet) {
                  try {
                    await refundBidder(bWallet, bid.amount)
                    await Bid.findByIdAndUpdate(bid._id, { status: BID_STATUS.REFUNDED })
                    console.log(`║  OK:   ${bName.substring(0, 12).padEnd(12)} <- ${(bid.amount + ' SOL').padEnd(12)} (refunded)${''.padEnd(8)}║`)
                  } catch (err) {
                    console.log(`║  FAIL: ${bName.substring(0, 12).padEnd(12)} <- ${(bid.amount + ' SOL').padEnd(12)} ${err.message.substring(0, 12)}${''.padEnd(3)}║`)
                  }
                }
              }
            } else {
              console.log('║  No bids were placed - nothing to refund.                     ║')
            }

            console.log('╚═══════════════════════════════════════════════════════════════╝')
            console.log('')
          }

          await auction.save()
        } catch (err) {
          console.error(`[SCHEDULER] Error closing auction ${auction._id}:`, err.message)
        }
      }
    } catch (err) {
      console.error('[SCHEDULER] Error in auction scheduler:', err.message)
    }
  })

  console.log('[SCHEDULER] Auction auto-close scheduler started (checks every 30 seconds)')
}

module.exports = { startAuctionScheduler }
